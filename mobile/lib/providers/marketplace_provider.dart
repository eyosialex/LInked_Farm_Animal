import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../models/marketplace_model.dart';

class CartItem {
  final Product product;
  int quantity;
  CartItem({required this.product, this.quantity = 1});
  double get subtotal => product.price * quantity;
}

class MarketplaceProvider extends ChangeNotifier {
  List<Product> _products = [];
  List<Order> _orders = [];
  final List<CartItem> _cart = [];
  bool _loading = false;
  String? _error;

  List<Product> get products => _products;
  List<Order> get orders => _orders;
  List<CartItem> get cart => List.unmodifiable(_cart);
  bool get loading => _loading;
  String? get error => _error;
  int get cartCount => _cart.fold(0, (sum, i) => sum + i.quantity);
  double get cartTotal => _cart.fold(0.0, (sum, i) => sum + i.subtotal);

  void _setLoading(bool v) { _loading = v; notifyListeners(); }

  Future<void> loadProducts({
    String? category,
    String? search,
    String? minPrice,
    String? maxPrice,
  }) async {
    _setLoading(true);
    _error = null;
    try {
      final q = <String, String>{};
      if (category != null) q['category'] = category;
      if (search != null) q['search'] = search;
      if (minPrice != null) q['min_price'] = minPrice;
      if (maxPrice != null) q['max_price'] = maxPrice;
      final data = await ApiClient.get('/marketplace/products', auth: false, query: q);
      _products = (data['products'] as List).map((e) => Product.fromJson(e)).toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _setLoading(false);
    }
  }

  Future<Product?> getProductDetail(int id) async {
    try {
      final data = await ApiClient.get('/marketplace/products/$id', auth: false);
      return Product.fromJson(data['product']);
    } catch (_) { return null; }
  }

  // Cart management
  void addToCart(Product product) {
    final idx = _cart.indexWhere((i) => i.product.id == product.id);
    if (idx >= 0) {
      _cart[idx].quantity++;
    } else {
      _cart.add(CartItem(product: product));
    }
    notifyListeners();
  }

  void removeFromCart(int productId) {
    _cart.removeWhere((i) => i.product.id == productId);
    notifyListeners();
  }

  void updateCartQuantity(int productId, int qty) {
    final idx = _cart.indexWhere((i) => i.product.id == productId);
    if (idx >= 0) {
      if (qty <= 0) {
        _cart.removeAt(idx);
      } else {
        _cart[idx].quantity = qty;
      }
      notifyListeners();
    }
  }

  void clearCart() { _cart.clear(); notifyListeners(); }

  Future<Order?> placeOrder({required String deliveryAddress, String? notes}) async {
    if (_cart.isEmpty) return null;
    try {
      final items = _cart
          .map((i) => {'product_id': i.product.id, 'quantity': i.quantity})
          .toList();
      final data = await ApiClient.post('/marketplace/orders', {
        'items': items,
        'delivery_address': deliveryAddress,
        if (notes != null) 'notes': notes,
      });
      final order = Order.fromJson(data['order']);
      _orders.insert(0, order);
      clearCart();
      return order;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }

  Future<void> loadOrders() async {
    _setLoading(true);
    _error = null;
    try {
      final data = await ApiClient.get('/marketplace/orders');
      _orders = (data['orders'] as List).map((e) => Order.fromJson(e)).toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _setLoading(false);
    }
  }
}
