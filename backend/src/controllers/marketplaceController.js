const { prisma, toNum } = require('../db');

const getSellerId = async (uid) => {
  const s = await prisma.seller.findUnique({ where: { user_id: uid }, select: { id: true } });
  if (!s) throw new Error('Seller profile not found.');
  return s.id;
};

// ── Seller profile ────────────────────────────────────────────
exports.getMySellerProfile = async (req, res) => {
  try {
    const s = await prisma.seller.findUnique({
      where: { user_id: req.user.id },
      include: { user: { select: { full_name: true, email: true } } },
    });
    if (!s) return res.status(404).json({ error: 'Seller profile not found.' });
    const { user, ...rest } = s;
    res.json({ seller: { ...rest, ...user } });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateMySellerProfile = async (req, res) => {
  const data = {};
  if (req.body.business_name !== undefined) data.business_name = req.body.business_name;
  if (req.body.location !== undefined)      data.location      = req.body.location;
  if (req.body.description !== undefined)   data.description   = req.body.description;
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields.' });
  try {
    const seller = await prisma.seller.update({
      where: { user_id: req.user.id },
      data,
    });
    res.json({ seller });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// ── Products ──────────────────────────────────────────────────
exports.getProducts = async (req, res) => {
  try {
    const where = { is_active: true };
    if (req.query.category)  where.category  = String(req.query.category);
    if (req.query.seller_id) where.seller_id = Number(req.query.seller_id);
    if (req.query.search) {
      const q = String(req.query.search);
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (req.query.min_price || req.query.max_price) {
      where.price = {};
      if (req.query.min_price) where.price.gte = Number(req.query.min_price);
      if (req.query.max_price) where.price.lte = Number(req.query.max_price);
    }

    const rows = await prisma.product.findMany({
      where,
      include: { seller: { select: { business_name: true, location: true, rating: true } } },
      orderBy: { created_at: 'desc' },
    });
    const products = rows.map(({ seller, ...p }) => ({
      ...p,
      seller_name: seller?.business_name ?? null,
      seller_location: seller?.location ?? null,
      seller_rating: seller?.rating ?? null,
    }));
    res.json({ products });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getProduct = async (req, res) => {
  try {
    const row = await prisma.product.findFirst({
      where: { id: Number(req.params.id), is_active: true },
      include: {
        seller: {
          select: {
            business_name: true,
            location: true,
            rating: true,
            user: { select: { phone_number: true } },
          },
        },
      },
    });
    if (!row) return res.status(404).json({ error: 'Product not found.' });
    const { seller, ...p } = row;
    res.json({
      product: {
        ...p,
        seller_name: seller?.business_name ?? null,
        seller_location: seller?.location ?? null,
        seller_rating: seller?.rating ?? null,
        seller_phone: seller?.user?.phone_number ?? null,
      },
    });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createProduct = async (req, res) => {
  const { name, description, category, price, quantity, unit, location, images } = req.body;
  if (!name || !category || price === undefined) return res.status(400).json({ error: 'name, category, price required.' });
  try {
    const sid = await getSellerId(req.user.id);
    const product = await prisma.product.create({
      data: {
        seller_id: sid,
        name,
        description: description || null,
        category,
        price: toNum(price),
        quantity: quantity ? Number(quantity) : 0,
        unit: unit || null,
        location: location || null,
        images: images || null,
      },
    });
    res.status(201).json({ product });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.updateProduct = async (req, res) => {
  const data = {};
  if (req.body.name !== undefined)        data.name        = req.body.name;
  if (req.body.description !== undefined) data.description = req.body.description;
  if (req.body.category !== undefined)    data.category    = req.body.category;
  if (req.body.price !== undefined)       data.price       = toNum(req.body.price);
  if (req.body.quantity !== undefined)    data.quantity    = Number(req.body.quantity);
  if (req.body.unit !== undefined)        data.unit        = req.body.unit;
  if (req.body.location !== undefined)    data.location    = req.body.location;
  if (req.body.is_active !== undefined)   data.is_active   = Boolean(req.body.is_active);
  if (req.body.images !== undefined)      data.images      = req.body.images;
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields.' });

  try {
    const sid = await getSellerId(req.user.id);
    const existing = await prisma.product.findFirst({
      where: { id: Number(req.params.id), seller_id: sid },
    });
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    const product = await prisma.product.update({
      where: { id: existing.id },
      data,
    });
    res.json({ product });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.deleteProduct = async (req, res) => {
  try {
    const sid = await getSellerId(req.user.id);
    await prisma.product.updateMany({
      where: { id: Number(req.params.id), seller_id: sid },
      data: { is_active: false },
    });
    res.json({ message: 'Product removed.' });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// ── Orders ────────────────────────────────────────────────────
exports.createOrder = async (req, res) => {
  const { items, delivery_address, notes } = req.body;
  if (!items || !items.length) return res.status(400).json({ error: 'items required.' });
  try {
    const result = await prisma.$transaction(async (tx) => {
      let total = 0;
      let sellerId = null;
      const resolved = [];

      for (const item of items) {
        const prod = await tx.product.findFirst({
          where: { id: Number(item.product_id), is_active: true },
        });
        if (!prod) {
          const err = new Error(`Product ${item.product_id} not found.`);
          err.statusCode = 404;
          throw err;
        }
        if (prod.quantity < item.quantity) {
          const err = new Error(`Insufficient stock: ${prod.name}`);
          err.statusCode = 400;
          throw err;
        }
        if (sellerId && sellerId !== prod.seller_id) {
          const err = new Error('All items must be from same seller.');
          err.statusCode = 400;
          throw err;
        }
        sellerId = prod.seller_id;
        const unitPrice = Number(prod.price);
        const sub = unitPrice * item.quantity;
        total += sub;
        resolved.push({
          product_id: prod.id,
          quantity: Number(item.quantity),
          unit_price: unitPrice,
          subtotal: sub,
        });
      }

      const order = await tx.order.create({
        data: {
          buyer_id: req.user.id,
          seller_id: sellerId,
          total_amount: total,
          delivery_address: delivery_address || null,
          notes: notes || null,
          items: {
            create: resolved,
          },
        },
      });

      for (const item of resolved) {
        await tx.product.update({
          where: { id: item.product_id },
          data: { quantity: { decrement: item.quantity } },
        });
      }

      const oiRows = await tx.orderItem.findMany({
        where: { order_id: order.id },
        include: { product: { select: { name: true } } },
      });
      const orderItems = oiRows.map(({ product, ...oi }) => ({
        ...oi,
        product_name: product?.name ?? null,
      }));
      return { order, items: orderItems };
    });

    res.status(201).json(result);
  } catch (e) {
    if (e.statusCode) return res.status(e.statusCode).json({ error: e.message });
    console.error(e); res.status(500).json({ error: 'Internal server error.' });
  }
};

exports.getOrders = async (req, res) => {
  try {
    if (req.user.role === 'seller') {
      const sid = await getSellerId(req.user.id);
      const rows = await prisma.order.findMany({
        where: { seller_id: sid },
        include: { buyer: { select: { full_name: true } } },
        orderBy: { created_at: 'desc' },
      });
      return res.json({
        orders: rows.map(({ buyer, ...o }) => ({ ...o, buyer_name: buyer?.full_name ?? null })),
      });
    }
    const rows = await prisma.order.findMany({
      where: { buyer_id: req.user.id },
      include: { seller: { select: { business_name: true } } },
      orderBy: { created_at: 'desc' },
    });
    res.json({
      orders: rows.map(({ seller, ...o }) => ({ ...o, seller_name: seller?.business_name ?? null })),
    });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.getOrder = async (req, res) => {
  try {
    const seller = await prisma.seller.findUnique({ where: { user_id: req.user.id }, select: { id: true } });
    const row = await prisma.order.findFirst({
      where: {
        id: Number(req.params.id),
        OR: [
          { buyer_id: req.user.id },
          ...(seller ? [{ seller_id: seller.id }] : []),
        ],
      },
      include: {
        items: { include: { product: { select: { name: true } } } },
      },
    });
    if (!row) return res.status(404).json({ error: 'Order not found.' });
    const { items, ...order } = row;
    res.json({
      order,
      items: items.map(({ product, ...oi }) => ({ ...oi, product_name: product?.name ?? null })),
    });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  const valid = ['confirmed', 'shipped', 'delivered', 'cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: `status must be: ${valid.join(', ')}` });
  try {
    const sid = await getSellerId(req.user.id);
    const existing = await prisma.order.findFirst({
      where: { id: Number(req.params.id), seller_id: sid },
    });
    if (!existing) return res.status(404).json({ error: 'Order not found.' });
    const order = await prisma.order.update({
      where: { id: existing.id },
      data: { status },
    });
    res.json({ order });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};
