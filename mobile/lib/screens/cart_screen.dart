import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../providers/marketplace_provider.dart';
import '../shared/widgets.dart';

class CartScreen extends StatefulWidget {
  const CartScreen({super.key});
  @override
  State<CartScreen> createState() => _CartScreenState();
}

class _CartScreenState extends State<CartScreen> {
  final _addressCtrl = TextEditingController();
  bool _placing = false;

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<MarketplaceProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Your Cart'),
        actions: [
          if (prov.cart.isNotEmpty)
            TextButton(
              onPressed: () => prov.clearCart(),
              child: const Text('Clear', style: TextStyle(color: Colors.white)),
            ),
        ],
      ),
      body: prov.cart.isEmpty
          ? const EmptyState(
              icon: Icons.shopping_cart_outlined,
              title: 'Your cart is empty',
              subtitle: 'Add products from the marketplace',
            )
          : Column(children: [
              Expanded(
                child: ListView.builder(
                  padding: const EdgeInsets.all(12),
                  itemCount: prov.cart.length,
                  itemBuilder: (_, i) {
                    final item = prov.cart[i];
                    return Card(
                      margin: const EdgeInsets.only(bottom: 8),
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Row(children: [
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(item.product.name,
                                  style: const TextStyle(fontWeight: FontWeight.bold)),
                              Text('\$${item.product.price.toStringAsFixed(2)}',
                                  style: const TextStyle(color: kPrimary)),
                            ]),
                          ),
                          Row(children: [
                            IconButton(
                              icon: const Icon(Icons.remove_circle_outline),
                              onPressed: () => prov.updateCartQuantity(
                                  item.product.id, item.quantity - 1),
                            ),
                            Text('${item.quantity}',
                                style: const TextStyle(
                                    fontWeight: FontWeight.bold, fontSize: 16)),
                            IconButton(
                              icon: const Icon(Icons.add_circle_outline),
                              onPressed: () => prov.updateCartQuantity(
                                  item.product.id, item.quantity + 1),
                            ),
                          ]),
                          Text('\$${item.subtotal.toStringAsFixed(2)}',
                              style: const TextStyle(
                                  fontWeight: FontWeight.bold, color: kPrimary)),
                        ]),
                      ),
                    );
                  },
                ),
              ),
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  boxShadow: [BoxShadow(
                      color: Colors.black.withOpacity(0.06),
                      blurRadius: 8, offset: const Offset(0, -2))],
                ),
                child: Column(children: [
                  TextField(
                    controller: _addressCtrl,
                    decoration: const InputDecoration(
                        labelText: 'Delivery Address',
                        prefixIcon: Icon(Icons.location_on_outlined)),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Total:', style: TextStyle(fontSize: 16)),
                      Text('\$${prov.cartTotal.toStringAsFixed(2)}',
                          style: const TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: kPrimary)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _placing ? null : () => _placeOrder(context, prov),
                      child: _placing
                          ? const SizedBox(height: 20, width: 20,
                              child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                          : const Text('Place Order'),
                    ),
                  ),
                ]),
              ),
            ]),
    );
  }

  Future<void> _placeOrder(BuildContext context, MarketplaceProvider prov) async {
    if (_addressCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Please enter a delivery address')));
      return;
    }
    setState(() => _placing = true);
    final order = await prov.placeOrder(deliveryAddress: _addressCtrl.text.trim());
    if (!mounted) return;
    setState(() => _placing = false);
    if (order != null) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Order placed successfully!'), backgroundColor: kPrimary));
      Navigator.pushReplacementNamed(context, '/orders');
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(prov.error ?? 'Failed to place order'),
              backgroundColor: const Color(0xFFD32F2F)));
    }
  }
}
