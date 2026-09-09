const db = require('../db');

const getSellerId = async (uid) => { const r = await db.query('SELECT id FROM sellers WHERE user_id = ?', [uid]); if (!r.rows[0]) throw new Error('Seller profile not found.'); return r.rows[0].id; };

// ── Seller profile ────────────────────────────────────────────
exports.getMySellerProfile = async (req, res) => {
  try {
    const r = await db.query('SELECT s.*, u.full_name, u.email FROM sellers s JOIN users u ON u.id = s.user_id WHERE s.user_id = ?', [req.user.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Seller profile not found.' });
    res.json({ seller: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateMySellerProfile = async (req, res) => {
  const { business_name, location, description } = req.body;
  const fields = []; const values = [];
  if (business_name !== undefined) { fields.push('business_name = ?'); values.push(business_name); }
  if (location !== undefined)      { fields.push('location = ?');      values.push(location); }
  if (description !== undefined)   { fields.push('description = ?');   values.push(description); }
  if (!fields.length) return res.status(400).json({ error: 'No fields.' });
  fields.push('updated_at = NOW()'); values.push(req.user.id);
  try {
    await db.query(`UPDATE sellers SET ${fields.join(', ')} WHERE user_id = ?`, values);
    const r = await db.query('SELECT * FROM sellers WHERE user_id = ?', [req.user.id]);
    res.json({ seller: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// ── Products ──────────────────────────────────────────────────
exports.getProducts = async (req, res) => {
  try {
    let sql = 'SELECT p.*, s.business_name AS seller_name, s.location AS seller_location, s.rating AS seller_rating FROM products p JOIN sellers s ON s.id = p.seller_id WHERE p.is_active = 1';
    const vals = [];
    if (req.query.category)  { sql += ' AND p.category = ?';      vals.push(req.query.category); }
    if (req.query.search)    { sql += ' AND (p.name LIKE ? OR p.description LIKE ?)'; vals.push(`%${req.query.search}%`, `%${req.query.search}%`); }
    if (req.query.seller_id) { sql += ' AND p.seller_id = ?';     vals.push(req.query.seller_id); }
    if (req.query.min_price) { sql += ' AND p.price >= ?';        vals.push(req.query.min_price); }
    if (req.query.max_price) { sql += ' AND p.price <= ?';        vals.push(req.query.max_price); }
    sql += ' ORDER BY p.created_at DESC';
    const r = await db.query(sql, vals);
    res.json({ products: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getProduct = async (req, res) => {
  try {
    const r = await db.query('SELECT p.*, s.business_name AS seller_name, s.location AS seller_location, s.rating AS seller_rating, u.phone_number AS seller_phone FROM products p JOIN sellers s ON s.id = p.seller_id JOIN users u ON u.id = s.user_id WHERE p.id = ? AND p.is_active = 1', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createProduct = async (req, res) => {
  const { name, description, category, price, quantity, unit, location, images } = req.body;
  if (!name || !category || price === undefined) return res.status(400).json({ error: 'name, category, price required.' });
  try {
    const sid = await getSellerId(req.user.id);
    const ins = await db.query(
      'INSERT INTO products (seller_id, name, description, category, price, quantity, unit, location, images) VALUES (?,?,?,?,?,?,?,?,?)',
      [sid, name, description||null, category, price, quantity||0, unit||null, location||null, images ? JSON.stringify(images) : null]
    );
    const r = await db.query('SELECT * FROM products WHERE id = ?', [ins.insertId]);
    res.status(201).json({ product: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.updateProduct = async (req, res) => {
  const allowed = ['name','description','category','price','quantity','unit','location','is_active'];
  const fields = []; const values = [];
  for (const k of allowed) { if (req.body[k] !== undefined) { fields.push(`${k} = ?`); values.push(req.body[k]); } }
  if (req.body.images !== undefined) { fields.push('images = ?'); values.push(JSON.stringify(req.body.images)); }
  if (!fields.length) return res.status(400).json({ error: 'No fields.' });
  fields.push('updated_at = NOW()');
  try {
    const sid = await getSellerId(req.user.id);
    values.push(req.params.id, sid);
    await db.query(`UPDATE products SET ${fields.join(', ')} WHERE id = ? AND seller_id = ?`, values);
    const r = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.deleteProduct = async (req, res) => {
  try {
    const sid = await getSellerId(req.user.id);
    await db.query('UPDATE products SET is_active = 0, updated_at = NOW() WHERE id = ? AND seller_id = ?', [req.params.id, sid]);
    res.json({ message: 'Product removed.' });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// ── Orders ────────────────────────────────────────────────────
exports.createOrder = async (req, res) => {
  const { items, delivery_address, notes } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'items required.' });
  try {
    let total = 0; let sellerId = null; const resolved = [];
    for (const item of items) {
      const p = await db.query('SELECT id, seller_id, price, quantity, name FROM products WHERE id = ? AND is_active = 1', [item.product_id]);
      if (!p.rows[0]) return res.status(404).json({ error: `Product ${item.product_id} not found.` });
      const prod = p.rows[0];
      if (prod.quantity < item.quantity) return res.status(400).json({ error: `Insufficient stock: ${prod.name}` });
      if (sellerId && sellerId !== prod.seller_id) return res.status(400).json({ error: 'All items must be from same seller.' });
      sellerId = prod.seller_id;
      const sub = parseFloat(prod.price) * item.quantity;
      total += sub;
      resolved.push({ ...item, unit_price: prod.price, subtotal: sub });
    }
    const ord = await db.query('INSERT INTO orders (buyer_id, seller_id, total_amount, delivery_address, notes) VALUES (?,?,?,?,?)', [req.user.id, sellerId, total, delivery_address||null, notes||null]);
    const orderId = ord.insertId;
    for (const item of resolved) {
      await db.query('INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES (?,?,?,?,?)', [orderId, item.product_id, item.quantity, item.unit_price, item.subtotal]);
      await db.query('UPDATE products SET quantity = quantity - ?, updated_at = NOW() WHERE id = ?', [item.quantity, item.product_id]);
    }
    const order = await db.query('SELECT * FROM orders WHERE id = ?', [orderId]);
    const oi    = await db.query('SELECT oi.*, p.name AS product_name FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?', [orderId]);
    res.status(201).json({ order: order.rows[0], items: oi.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getOrders = async (req, res) => {
  try {
    let sql, vals;
    if (req.user.role === 'seller') {
      const sid = await getSellerId(req.user.id);
      sql = 'SELECT o.*, u.full_name AS buyer_name FROM orders o JOIN users u ON u.id = o.buyer_id WHERE o.seller_id = ? ORDER BY o.created_at DESC'; vals = [sid];
    } else {
      sql = 'SELECT o.*, s.business_name AS seller_name FROM orders o JOIN sellers s ON s.id = o.seller_id WHERE o.buyer_id = ? ORDER BY o.created_at DESC'; vals = [req.user.id];
    }
    const r = await db.query(sql, vals);
    res.json({ orders: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.getOrder = async (req, res) => {
  try {
    const r  = await db.query('SELECT * FROM orders WHERE id = ? AND (buyer_id = ? OR seller_id IN (SELECT id FROM sellers WHERE user_id = ?))', [req.params.id, req.user.id, req.user.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Order not found.' });
    const oi = await db.query('SELECT oi.*, p.name AS product_name FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ?', [req.params.id]);
    res.json({ order: r.rows[0], items: oi.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  const valid = ['confirmed','shipped','delivered','cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: `status must be: ${valid.join(', ')}` });
  try {
    const sid = await getSellerId(req.user.id);
    await db.query('UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ? AND seller_id = ?', [status, req.params.id, sid]);
    const r = await db.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Order not found.' });
    res.json({ order: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};
