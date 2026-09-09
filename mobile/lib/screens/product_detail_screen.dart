import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../models/marketplace_model.dart';
import '../providers/marketplace_provider.dart';
import '../shared/widgets.dart';

class ProductDetailScreen extends StatelessWidget {
  const ProductDetailScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final product =
        ModalRoute.of(context)!.settings.arguments as Product;
    final prov = context.watch<MarketplaceProvider>();

    return Scaffold(
      appBar: AppBar(
        title: Text(product.name),
        actions: [
          Stack(children: [
            IconButton(
              icon: const Icon(Icons.shopping_cart_outlined),
              onPressed: () => Navigator.pushNamed(context, '/cart'),
            ),
            if (prov.cartCount > 0)
              Positioned(
                right: 6,
                top: 6,
                child: Container(
                  padding: const EdgeInsets.all(3),
                  decoration: const BoxDecoration(
                      color: kAccent, shape: BoxShape.circle),
                  child: Text('${prov.cartCount}',
                      style: const TextStyle(
                          fontSize: 10, fontWeight: FontWeight.bold)),
                ),
              ),
          ]),
        ],
      ),
      body: SingleChildScrollView(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          // Image placeholder
          Container(
            width: double.infinity,
            height: 220,
            color: kPrimary.withOpacity(0.06),
            child: Center(
              child: Icon(product.categoryIcon,
                  size: 80, color: kPrimary.withOpacity(0.3)),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Name + price
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Text(product.name,
                          style: const TextStyle(
                              fontSize: 22, fontWeight: FontWeight.bold)),
                    ),
                    const SizedBox(width: 12),
                    Text(
                      '\$${product.price.toStringAsFixed(2)}',
                      style: const TextStyle(
                          fontSize: 22,
                          fontWeight: FontWeight.bold,
                          color: kPrimary),
                    ),
                  ],
                ),
                if (product.unit != null)
                  Text('per ${product.unit}',
                      style: const TextStyle(color: kTextMid)),
                const SizedBox(height: 10),
                // Category + stock
                Row(children: [
                  StatusChip(label: product.category, color: kPrimary),
                  const SizedBox(width: 8),
                  StatusChip(
                    label: product.quantity > 0
                        ? '${product.quantity} in stock'
                        : 'Out of stock',
                    color: product.quantity > 0
                        ? const Color(0xFF2E7D32)
                        : const Color(0xFFD32F2F),
                  ),
                ]),
                const SizedBox(height: 16),
                // Seller info
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(children: [
                      InfoRow(
                          icon: Icons.store,
                          label: 'Seller',
                          value: product.sellerName ?? 'Unknown'),
                      if (product.location != null)
                        InfoRow(
                            icon: Icons.location_on,
                            label: 'Location',
                            value: product.location!),
                      if (product.sellerPhone != null)
                        InfoRow(
                            icon: Icons.phone,
                            label: 'Contact',
                            value: product.sellerPhone!),
                      if (product.sellerRating != null)
                        InfoRow(
                            icon: Icons.star,
                            label: 'Seller Rating',
                            value:
                                '${product.sellerRating!.toStringAsFixed(1)} / 5.0'),
                    ]),
                  ),
                ),
                const SizedBox(height: 16),
                // Description
                if (product.description != null) ...[
                  const Text('Description',
                      style: TextStyle(
                          fontSize: 16, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  Text(product.description!,
                      style: const TextStyle(
                          fontSize: 15,
                          height: 1.6,
                          color: kTextDark)),
                  const SizedBox(height: 20),
                ],
              ],
            ),
          ),
        ]),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: ElevatedButton.icon(
            icon: const Icon(Icons.add_shopping_cart),
            label: const Text('Add to Cart'),
            onPressed: product.quantity == 0
                ? null
                : () {
                    prov.addToCart(product);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(
                        content: Text('${product.name} added to cart'),
                        action: SnackBarAction(
                          label: 'View Cart',
                          onPressed: () =>
                              Navigator.pushNamed(context, '/cart'),
                        ),
                      ),
                    );
                  },
          ),
        ),
      ),
    );
  }
}
