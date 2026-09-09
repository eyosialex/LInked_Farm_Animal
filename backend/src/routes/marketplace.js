const express = require('express');
const router = express.Router();
const marketplaceController = require('../controllers/marketplaceController');
const { authenticate, authorize } = require('../middleware/auth');

// ─── SELLER PROFILE ──────────────────────────────────────────
router.get('/seller/profile', authenticate, authorize('seller'), marketplaceController.getMySellerProfile);
router.patch('/seller/profile', authenticate, authorize('seller'), marketplaceController.updateMySellerProfile);

// ─── PRODUCTS (public read) ───────────────────────────────────
router.get('/products', marketplaceController.getProducts);
router.get('/products/:id', marketplaceController.getProduct);

// Seller manages their own products
router.post('/products', authenticate, authorize('seller'), marketplaceController.createProduct);
router.patch('/products/:id', authenticate, authorize('seller'), marketplaceController.updateProduct);
router.delete('/products/:id', authenticate, authorize('seller'), marketplaceController.deleteProduct);

// ─── ORDERS ──────────────────────────────────────────────────
// Any authenticated user can place an order; seller manages fulfilment
router.post('/orders', authenticate, marketplaceController.createOrder);
router.get('/orders', authenticate, marketplaceController.getOrders);
router.get('/orders/:id', authenticate, marketplaceController.getOrder);
router.patch('/orders/:id/status', authenticate, authorize('seller'), marketplaceController.updateOrderStatus);

module.exports = router;
