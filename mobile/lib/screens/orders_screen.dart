import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../core/theme.dart';
import '../models/marketplace_model.dart';
import '../providers/marketplace_provider.dart';
import '../shared/widgets.dart';

class OrdersScreen extends StatefulWidget {
  const OrdersScreen({super.key});
  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends State<OrdersScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback(
        (_) => context.read<MarketplaceProvider>().loadOrders());
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<MarketplaceProvider>();
    return Scaffold(
      appBar: AppBar(title: const Text('My Orders')),
      body: LoadingOverlay(
        loading: prov.loading,
        child: prov.orders.isEmpty && !prov.loading
            ? EmptyState(
                icon: Icons.receipt_long_outlined,
                title: 'No orders yet',
                action: ElevatedButton(
                  onPressed: () => Navigator.pushNamed(context, '/marketplace'),
                  child: const Text('Go to Marketplace'),
                ),
              )
            : ListView.builder(
                padding: const EdgeInsets.all(12),
                itemCount: prov.orders.length,
                itemBuilder: (ctx, i) => _OrderCard(order: prov.orders[i]),
              ),
      ),
    );
  }
}

class _OrderCard extends StatelessWidget {
  final Order order;
  const _OrderCard({required this.order});

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Text('Order #${order.id}',
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
              const Spacer(),
              StatusChip(label: order.status, color: order.statusColor),
            ]),
            const SizedBox(height: 6),
            if (order.sellerName != null)
              Text('Seller: ${order.sellerName}',
                  style: const TextStyle(color: kTextMid, fontSize: 13)),
            if (order.deliveryAddress != null)
              Row(children: [
                const Icon(Icons.location_on, size: 13, color: kTextMid),
                const SizedBox(width: 2),
                Expanded(
                    child: Text(order.deliveryAddress!,
                        style: const TextStyle(fontSize: 12, color: kTextMid))),
              ]),
            const SizedBox(height: 8),
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              if (order.createdAt != null)
                Text(DateFormat('MMM d, yyyy').format(order.createdAt!.toLocal()),
                    style: const TextStyle(fontSize: 12, color: kTextMid)),
              Text('\$${order.totalAmount.toStringAsFixed(2)}',
                  style: const TextStyle(
                      fontWeight: FontWeight.bold, color: kPrimary, fontSize: 16)),
            ]),
          ]),
        ),
      );
}
