import React, { useCallback, useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { Order, OrderItem, Product } from '../types/api';
import {
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorBanner,
  formatCurrency,
  formatDate,
  Input,
  LoadingState,
  ModalSheet,
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

const CATEGORIES = [
  { label: 'All', value: 'all' },
  { label: 'Feed', value: 'feed' },
  { label: 'Equipment', value: 'equipment' },
  { label: 'Medicine', value: 'medicine' },
  { label: 'Housing', value: 'housing' },
  { label: 'Livestock', value: 'livestock' },
  { label: 'Supplies', value: 'supplies' },
  { label: 'Other', value: 'other' },
];

export function MarketplaceScreen({ onRequireAuth }: { onRequireAuth: () => void }) {
  const { user } = useAuth();
  const cart = useCart();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'shop' | 'cart' | 'orders' | 'seller'>('shop');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  // Product detail
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Cart checkout
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  // Order detail modal
  const [selectedOrder, setSelectedOrder] = useState<{ order: Order; items: OrderItem[] } | null>(null);

  // Seller studio
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('feed');
  const [prodPrice, setProdPrice] = useState('');
  const [prodQty, setProdQty] = useState('10');
  const [prodUnit, setProdUnit] = useState('bag');
  const [prodLocation, setProdLocation] = useState('');
  const [prodDesc, setProdDesc] = useState('');

  const [bizName, setBizName] = useState('');
  const [bizLoc, setBizLoc] = useState('');
  const [bizDesc, setBizDesc] = useState('');

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.marketplace.products({
        search: search.trim() || undefined,
        category: category !== 'all' ? category : undefined,
      });
      setProducts(res.products);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.marketplace.orders.list();
      setOrders(res.orders);
    } catch {
      // ignore
    }
  }, [user]);

  const loadSellerProfile = useCallback(async () => {
    if (!user || user.role !== 'seller') return;
    try {
      const res = await api.marketplace.sellerProfile();
      setBizName(res.seller.business_name || '');
      setBizLoc(res.seller.location || '');
      setBizDesc(res.seller.description || '');
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (tab === 'orders') loadOrders();
    if (tab === 'seller') {
      loadSellerProfile();
      loadOrders();
    }
  }, [tab, loadOrders, loadSellerProfile]);

  const handleAddToCart = (p: Product) => {
    const res = cart.addItem(p, 1);
    if (!res.ok) {
      showToast(res.error || 'Could not add item', 'error');
    } else {
      showToast(`${p.name} added to cart`, 'success');
    }
  };

  const placeOrder = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!deliveryAddress.trim()) {
      showToast('Please enter a delivery address', 'error');
      return;
    }
    setPlacingOrder(true);
    try {
      await api.marketplace.orders.create({
        items: cart.items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        delivery_address: deliveryAddress.trim(),
        notes: orderNotes.trim() || undefined,
      });
      cart.clearCart();
      setDeliveryAddress('');
      setOrderNotes('');
      showToast('Order placed successfully!', 'success');
      setTab('orders');
      loadOrders();
      loadProducts();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to place order', 'error');
    } finally {
      setPlacingOrder(false);
    }
  };

  const openOrderDetail = async (orderId: number) => {
    try {
      const res = await api.marketplace.orders.get(orderId);
      setSelectedOrder(res);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to load order details', 'error');
    }
  };

  const updateOrderStatus = async (orderId: number, status: string) => {
    try {
      await api.marketplace.orders.updateStatus(orderId, status);
      showToast(`Order marked ${status}`, 'success');
      loadOrders();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update status', 'error');
    }
  };

  const saveSellerProfile = async () => {
    try {
      await api.marketplace.updateSellerProfile({
        business_name: bizName.trim(),
        location: bizLoc.trim(),
        description: bizDesc.trim(),
      });
      showToast('Seller profile updated', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update profile', 'error');
    }
  };

  const createProduct = async () => {
    if (!prodName.trim() || !prodPrice) {
      showToast('Name and price are required', 'error');
      return;
    }
    try {
      await api.marketplace.createProduct({
        name: prodName.trim(),
        category: prodCategory,
        price: Number(prodPrice),
        quantity: Number(prodQty) || 0,
        unit: prodUnit.trim() || null,
        location: prodLocation.trim() || null,
        description: prodDesc.trim() || null,
      });
      setProdModalOpen(false);
      setProdName('');
      setProdPrice('');
      setProdDesc('');
      showToast('Product published to marketplace!', 'success');
      loadProducts();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to create product', 'error');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.toolbar}>
        <ChipGroup
          options={[
            { label: 'Shop Products', value: 'shop' },
            { label: `Cart (${cart.count})`, value: 'cart' },
            ...(user ? [{ label: 'Orders', value: 'orders' }] : []),
            ...(user?.role === 'seller' ? [{ label: 'Seller Studio', value: 'seller' }] : []),
          ]}
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
        />
        {user?.role === 'seller' ? (
          <Button
            label="Add Product"
            icon="add-circle-outline"
            onPress={() => setProdModalOpen(true)}
          />
        ) : null}
      </View>

      {tab === 'shop' ? (
        <>
          <Card style={styles.filterCard}>
            <View style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Input
                  containerStyle={{ flex: 1, marginBottom: 0 }}
                  icon="search-outline"
                  placeholder="Search feed, medicines, equipment, livestock..."
                  value={search}
                  onChangeText={setSearch}
                  onSubmitEditing={loadProducts}
                />
                <Button label="Search" onPress={loadProducts} />
              </View>
              <ChipGroup options={CATEGORIES} value={category} onChange={setCategory} />
            </View>
          </Card>

          <ErrorBanner message={error} onRetry={loadProducts} />

          {loading ? (
            <LoadingState message="Loading marketplace products..." />
          ) : products.length === 0 ? (
            <EmptyState
              icon="storefront-outline"
              title="No products found"
              subtitle="Adjust your search or category filter, or add products as a Seller."
            />
          ) : (
            <View style={styles.grid}>
              {products.map((p) => (
                <Card key={p.id} onPress={() => setSelectedProduct(p)} style={styles.productCard}>
                  <View style={styles.productBanner}>
                    <Ionicons name="cube-outline" size={28} color={colors.primaryMid} />
                    <StatusPill label={p.category} />
                  </View>
                  <Text style={styles.productTitle} numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text style={styles.productSub} numberOfLines={2}>
                    {p.description || `${p.category} supply from ${p.seller_name || 'Verified Seller'}`}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text style={styles.sellerName}>{p.seller_name || 'Seller'}</Text>
                    <Text style={styles.stockText}>
                      {p.quantity} {p.unit || 'units'} in stock
                    </Text>
                  </View>
                  <View style={styles.priceBar}>
                    <Text style={styles.priceText}>{formatCurrency(p.price)}</Text>
                    <Button
                      label={p.quantity > 0 ? 'Add to Cart' : 'Out of Stock'}
                      size="sm"
                      disabled={p.quantity <= 0}
                      icon="cart-outline"
                      onPress={() => handleAddToCart(p)}
                    />
                  </View>
                </Card>
              ))}
            </View>
          )}
        </>
      ) : tab === 'cart' ? (
        cart.items.length === 0 ? (
          <EmptyState
            icon="cart-outline"
            title="Your cart is empty"
            subtitle="Browse the marketplace and add supplies or livestock equipment."
            action={<Button label="Browse Marketplace" onPress={() => setTab('shop')} />}
          />
        ) : (
          <View style={styles.cartLayout}>
            <Card style={{ flex: 1.4, minWidth: 300, gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={styles.productTitle}>Cart Items ({cart.count})</Text>
                <Button label="Clear Cart" size="sm" variant="ghost" onPress={cart.clearCart} />
              </View>
              {cart.items.map((item) => (
                <View key={item.product.id} style={styles.cartRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.productTitle}>{item.product.name}</Text>
                    <Text style={styles.sellerName}>
                      {formatCurrency(item.product.price)} / {item.product.unit || 'unit'}
                    </Text>
                  </View>
                  <View style={styles.qtyBox}>
                    <Pressable
                      onPress={() => cart.updateQty(item.product.id, item.quantity - 1)}
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="remove" size={16} color={colors.text} />
                    </Pressable>
                    <Text style={styles.qtyVal}>{item.quantity}</Text>
                    <Pressable
                      onPress={() => cart.updateQty(item.product.id, item.quantity + 1)}
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="add" size={16} color={colors.text} />
                    </Pressable>
                  </View>
                  <Text style={styles.priceText}>
                    {formatCurrency(Number(item.product.price) * item.quantity)}
                  </Text>
                </View>
              ))}
            </Card>

            <Card style={{ flex: 1, minWidth: 280, gap: 12 }}>
              <Text style={styles.productTitle}>Order Checkout</Text>
              <Input
                label="Delivery Address *"
                icon="location-outline"
                placeholder="Farm location, street or town"
                value={deliveryAddress}
                onChangeText={setDeliveryAddress}
              />
              <Input
                label="Delivery Notes"
                multiline
                placeholder="Gate instructions or contact note"
                value={orderNotes}
                onChangeText={setOrderNotes}
              />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalVal}>{formatCurrency(cart.total)}</Text>
              </View>
              <Button
                label="Place Order"
                size="lg"
                loading={placingOrder}
                onPress={placeOrder}
              />
            </Card>
          </View>
        )
      ) : tab === 'orders' ? (
        orders.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No orders yet"
            subtitle="Orders you place or receive will appear here."
          />
        ) : (
          <View style={styles.grid}>
            {orders.map((o) => (
              <Card key={o.id} onPress={() => openOrderDetail(o.id)} style={styles.orderCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.productTitle}>Order #{o.id}</Text>
                  <StatusPill label={o.status} />
                </View>
                <Text style={styles.sellerName}>
                  {user?.role === 'seller'
                    ? `Buyer: ${o.buyer_name || `#${o.buyer_id}`}`
                    : `Seller: ${o.seller_name || `#${o.seller_id}`}`}
                </Text>
                <Text style={styles.stockText}>Placed: {formatDate(o.created_at)}</Text>
                {o.delivery_address ? (
                  <Text style={styles.stockText}>To: {o.delivery_address}</Text>
                ) : null}
                <View style={styles.priceBar}>
                  <Text style={styles.priceText}>{formatCurrency(o.total_amount)}</Text>
                  <Button label="View Items" size="sm" variant="secondary" onPress={() => openOrderDetail(o.id)} />
                </View>
                {user?.role === 'seller' ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {['confirmed', 'shipped', 'delivered', 'cancelled'].map((st) => (
                      <Button
                        key={st}
                        label={st}
                        size="sm"
                        variant={o.status === st ? 'primary' : 'outline'}
                        onPress={() => updateOrderStatus(o.id, st)}
                      />
                    ))}
                  </View>
                ) : null}
              </Card>
            ))}
          </View>
        )
      ) : (
        <View style={{ gap: 16 }}>
          <Card style={{ maxWidth: 640 }}>
            <Text style={[styles.productTitle, { marginBottom: 12 }]}>Seller Business Profile</Text>
            <Input label="Business Name" value={bizName} onChangeText={setBizName} />
            <Input label="Location" value={bizLoc} onChangeText={setBizLoc} />
            <Input label="Description" multiline value={bizDesc} onChangeText={setBizDesc} />
            <Button label="Save Business Profile" onPress={saveSellerProfile} />
          </Card>
        </View>
      )}

      {/* Product Detail Modal */}
      <ModalSheet
        visible={!!selectedProduct}
        title={selectedProduct?.name || ''}
        subtitle={`${selectedProduct?.category || ''} • ${selectedProduct?.seller_name || 'Seller'}`}
        onClose={() => setSelectedProduct(null)}
      >
        {selectedProduct ? (
          <View style={{ gap: 14 }}>
            <Text style={styles.productSub}>
              {selectedProduct.description || 'Quality agricultural product available for farm delivery.'}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.stockText}>
                Stock: {selectedProduct.quantity} {selectedProduct.unit || 'units'}
              </Text>
              {selectedProduct.location ? (
                <Text style={styles.stockText}>Location: {selectedProduct.location}</Text>
              ) : null}
            </View>
            <View style={styles.priceBar}>
              <Text style={styles.totalVal}>{formatCurrency(selectedProduct.price)}</Text>
              <Button
                label="Add to Cart"
                icon="cart-outline"
                disabled={selectedProduct.quantity <= 0}
                onPress={() => {
                  handleAddToCart(selectedProduct);
                  setSelectedProduct(null);
                }}
              />
            </View>
          </View>
        ) : null}
      </ModalSheet>

      {/* Order Items Modal */}
      <ModalSheet
        visible={!!selectedOrder}
        title={`Order #${selectedOrder?.order.id || ''}`}
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder ? (
          <View style={{ gap: 12 }}>
            <StatusPill label={selectedOrder.order.status} />
            {selectedOrder.items.map((it) => (
              <View key={it.id} style={styles.cartRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.productTitle}>{it.product_name || `Product #${it.product_id}`}</Text>
                  <Text style={styles.stockText}>
                    {it.quantity} × {formatCurrency(it.unit_price)}
                  </Text>
                </View>
                <Text style={styles.priceText}>{formatCurrency(it.subtotal)}</Text>
              </View>
            ))}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Order Total</Text>
              <Text style={styles.totalVal}>{formatCurrency(selectedOrder.order.total_amount)}</Text>
            </View>
          </View>
        ) : null}
      </ModalSheet>

      {/* Create Product Modal */}
      <ModalSheet
        visible={prodModalOpen}
        title="Add Marketplace Product"
        onClose={() => setProdModalOpen(false)}
      >
        <Input label="Product Name *" value={prodName} onChangeText={setProdName} placeholder="e.g. Premium Dairy Concentrate 50kg" />
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.stockText}>Category</Text>
          <ChipGroup
            options={CATEGORIES.filter((c) => c.value !== 'all')}
            value={prodCategory}
            onChange={setProdCategory}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Input containerStyle={{ flex: 1 }} label="Price ($) *" keyboardType="numeric" value={prodPrice} onChangeText={setProdPrice} />
          <Input containerStyle={{ flex: 1 }} label="Quantity" keyboardType="numeric" value={prodQty} onChangeText={setProdQty} />
          <Input containerStyle={{ flex: 1 }} label="Unit" value={prodUnit} onChangeText={setProdUnit} placeholder="bag / kg" />
        </View>
        <Input label="Location" value={prodLocation} onChangeText={setProdLocation} />
        <Input label="Description" multiline value={prodDesc} onChangeText={setProdDesc} />
        <Button label="Publish Product" onPress={createProduct} />
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 32 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  filterCard: { padding: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  productCard: { flex: 1, minWidth: 260, maxWidth: 360, gap: 10 },
  orderCard: { flex: 1, minWidth: 290, maxWidth: 440, gap: 8 },
  productBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    padding: 12,
    borderRadius: radii.md,
  },
  productTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  productSub: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  sellerName: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  stockText: { fontSize: 12, color: colors.textMuted },
  priceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  priceText: { fontSize: 17, fontWeight: '800', color: colors.primaryMid },
  cartLayout: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qtyBox: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  qtyVal: { fontSize: 14, fontWeight: '700', minWidth: 20, textAlign: 'center' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: colors.textSecondary },
  totalVal: { fontSize: 22, fontWeight: '800', color: colors.primary },
});
