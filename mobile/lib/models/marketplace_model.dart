import 'package:flutter/material.dart';

class Product {
  final int id;
  final int sellerId;
  final String name;
  final String? description;
  final String category;
  final double price;
  final int quantity;
  final String? unit;
  final String? location;
  final List<String> images;
  final bool isActive;
  final String? sellerName;
  final double? sellerRating;
  final String? sellerPhone;

  const Product({
    required this.id,
    required this.sellerId,
    required this.name,
    this.description,
    required this.category,
    required this.price,
    this.quantity = 0,
    this.unit,
    this.location,
    this.images = const [],
    this.isActive = true,
    this.sellerName,
    this.sellerRating,
    this.sellerPhone,
  });

  factory Product.fromJson(Map<String, dynamic> j) {
    List<String> parseImages(dynamic raw) {
      if (raw == null) return [];
      if (raw is List) return raw.map((e) => e.toString()).toList();
      return [];
    }

    return Product(
      id: j['id'],
      sellerId: j['seller_id'],
      name: j['name'] ?? '',
      description: j['description'],
      category: j['category'] ?? '',
      price: double.tryParse(j['price']?.toString() ?? '0') ?? 0.0,
      quantity: j['quantity'] ?? 0,
      unit: j['unit'],
      location: j['location'],
      images: parseImages(j['images']),
      isActive: j['is_active'] ?? true,
      sellerName: j['seller_name'],
      sellerRating: double.tryParse(j['seller_rating']?.toString() ?? ''),
      sellerPhone: j['seller_phone'],
    );
  }

  IconData get categoryIcon {
    switch (category) {
      case 'feed': return Icons.grass;
      case 'equipment': return Icons.build;
      case 'medicine': return Icons.medical_services;
      case 'housing': return Icons.home;
      case 'livestock': return Icons.pets;
      case 'supplies': return Icons.inventory;
      default: return Icons.shopping_bag;
    }
  }
}

class Order {
  final int id;
  final int buyerId;
  final int sellerId;
  final String status;
  final double totalAmount;
  final String? deliveryAddress;
  final String? notes;
  final String? sellerName;
  final String? buyerName;
  final List<OrderItem> items;
  final DateTime? createdAt;

  const Order({
    required this.id,
    required this.buyerId,
    required this.sellerId,
    required this.status,
    required this.totalAmount,
    this.deliveryAddress,
    this.notes,
    this.sellerName,
    this.buyerName,
    this.items = const [],
    this.createdAt,
  });

  factory Order.fromJson(Map<String, dynamic> j) => Order(
        id: j['id'],
        buyerId: j['buyer_id'],
        sellerId: j['seller_id'],
        status: j['status'] ?? 'pending',
        totalAmount: double.tryParse(j['total_amount']?.toString() ?? '0') ?? 0.0,
        deliveryAddress: j['delivery_address'],
        notes: j['notes'],
        sellerName: j['seller_name'],
        buyerName: j['buyer_name'],
        createdAt: j['created_at'] != null ? DateTime.tryParse(j['created_at']) : null,
      );

  Color get statusColor {
    switch (status) {
      case 'confirmed': return const Color(0xFF1565C0);
      case 'shipped': return const Color(0xFFF57C00);
      case 'delivered': return const Color(0xFF2E7D32);
      case 'cancelled': return const Color(0xFFD32F2F);
      default: return const Color(0xFF757575);
    }
  }
}

class OrderItem {
  final int id;
  final int orderId;
  final int productId;
  final int quantity;
  final double unitPrice;
  final double subtotal;
  final String? productName;

  const OrderItem({
    required this.id,
    required this.orderId,
    required this.productId,
    required this.quantity,
    required this.unitPrice,
    required this.subtotal,
    this.productName,
  });

  factory OrderItem.fromJson(Map<String, dynamic> j) => OrderItem(
        id: j['id'],
        orderId: j['order_id'],
        productId: j['product_id'],
        quantity: j['quantity'],
        unitPrice: double.tryParse(j['unit_price']?.toString() ?? '0') ?? 0.0,
        subtotal: double.tryParse(j['subtotal']?.toString() ?? '0') ?? 0.0,
        productName: j['product_name'],
      );
}
