import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../models/marketplace_model.dart';
import '../providers/marketplace_provider.dart';
import '../shared/widgets.dart';

class MarketplaceScreen extends StatefulWidget {
  const MarketplaceScreen({super.key});
  @override
  State<MarketplaceScreen> createState() => _MarketplaceScreenState();
}

class _MarketplaceScreenState extends State<MarketplaceScreen> {
  final _searchCtrl = TextEditingController();
  String? _selectedCategory;

  final _categories = [
    'All', 'feed', 'equipment', 'medicine', 'housing', 'livestock', 'supplies', 'other'
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback(
        (_) => context.read<MarketplaceProvider>().loadProducts());
  }

  void _search() {
    context.read<MarketplaceProvider>().loadProducts(
          search: _searchCtrl.text.trim().isEmpty ? null : _searchCtrl.text.trim(),
          category: (_selectedCategory == null || _selectedCategory == 'All')
              ? null
              : _selectedCategory,
        );
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<MarketplaceProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Marketplace'),
        actions: [
          Stack(children: [
            IconButton(
              icon: const Icon(Icons.shopping_cart_outlined),
              onPressed: () => Navigator.pushNamed(context, '/cart'),
            ),
            if (prov.cartCount > 0)
              Positioned(
                right: 6, top: 6,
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
      body: Column(children: [
        // Search bar
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 0),
          child: TextField(
            controller: _searchCtrl,
            decoration: InputDecoration(
              hintText: 'Search products...',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: IconButton(
                  icon: const Icon(Icons.search), onPressed: _search),
            ),
            onSubmitted: (_) => _search(),
          ),
        ),
        // Category filter
        SizedBox(
          height: 46,
          child: ListView.builder(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            itemCount: _categories.length,
            itemBuilder: (_, i) {
              final cat = _categories[i];
              final sel = _selectedCategory == cat ||
                  (cat == 'All' && _selectedCategory == null);
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  label: Text(cat),
                  selected: sel,
                  selectedColor: kPrimary,
                  labelStyle: TextStyle(color: sel ? Colors.white : kPrimary),
                  onSelected: (_) {
                    setState(() => _selectedCategory = cat == 'All' ? null : cat);
                    _search();
                  },
                ),
              );
            },
          ),
        ),
        // Products grid
        Expanded(
          child: LoadingOverlay(
            loading: prov.loading,
            child: prov.products.isEmpty && !prov.loading
                ? const EmptyState(icon: Icons.shopping_bag_outlined, title: 'No products found')
                : GridView.builder(
                    padding: const EdgeInsets.all(12),
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      crossAxisSpacing: 10,
                      mainAxisSpacing: 10,
                      childAspectRatio: 0.72,
                    ),
                    itemCount: prov.products.length,
                    itemBuilder: (ctx, i) => _ProductCard(product: prov.products[i]),
                  ),
          ),
        ),
      ]),
    );
  }
}

class _ProductCard extends StatelessWidget {
  final Product product;
  const _ProductCard({required this.product});

  @override
  Widget build(BuildContext context) => Card(
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => Navigator.pushNamed(context, '/product_detail',
              arguments: product),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            // Image placeholder
            Container(
              height: 110,
              decoration: BoxDecoration(
                color: kPrimary.withOpacity(0.08),
                borderRadius: const BorderRadius.vertical(top: Radius.circular(12)),
              ),
              child: Center(
                child: Icon(product.categoryIcon, size: 46, color: kPrimary.withOpacity(0.5)),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(product.name,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                        fontWeight: FontWeight.bold, fontSize: 13)),
                const SizedBox(height: 4),
                Text('\$${product.price.toStringAsFixed(2)}${product.unit != null ? " /${product.unit}" : ""}',
                    style: const TextStyle(
                        color: kPrimary, fontWeight: FontWeight.bold, fontSize: 14)),
                const SizedBox(height: 4),
                if (product.sellerName != null)
                  Text(product.sellerName!,
                      style: const TextStyle(fontSize: 11, color: kTextMid)),
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 6)),
                    onPressed: product.quantity == 0
                        ? null
                        : () {
                            context.read<MarketplaceProvider>().addToCart(product);
                            ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                    content: Text('Added to cart'),
                                    duration: Duration(seconds: 1)));
                          },
                    child: Text(product.quantity == 0 ? 'Out of stock' : 'Add to Cart',
                        style: const TextStyle(fontSize: 12)),
                  ),
                ),
              ]),
            ),
          ]),
        ),
      );
}
