import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/theme.dart';
import '../models/learning_model.dart';
import '../providers/learning_provider.dart';
import '../shared/widgets.dart';

class LearningScreen extends StatefulWidget {
  const LearningScreen({super.key});
  @override
  State<LearningScreen> createState() => _LearningScreenState();
}

class _LearningScreenState extends State<LearningScreen> {
  String? _selectedCategory;
  final _searchCtrl = TextEditingController();

  final _categories = [
    'All', 'cattle', 'sheep', 'goats', 'poultry',
    'animal_health', 'nutrition', 'breeding', 'housing', 'hygiene', 'farm_management',
  ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<LearningProvider>().loadMaterials();
      context.read<LearningProvider>().loadMyProgress();
    });
  }

  void _search() {
    context.read<LearningProvider>().loadMaterials(
          category: (_selectedCategory == null || _selectedCategory == 'All')
              ? null
              : _selectedCategory,
          search: _searchCtrl.text.trim().isEmpty ? null : _searchCtrl.text.trim(),
        );
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<LearningProvider>();
    return Scaffold(
      appBar: AppBar(title: const Text('Learning')),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 10, 12, 0),
          child: TextField(
            controller: _searchCtrl,
            decoration: const InputDecoration(
              hintText: 'Search materials...',
              prefixIcon: Icon(Icons.search),
            ),
            onSubmitted: (_) => _search(),
          ),
        ),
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
                  label: Text(cat.replaceAll('_', ' ')),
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
        Expanded(
          child: LoadingOverlay(
            loading: prov.loading,
            child: prov.materials.isEmpty && !prov.loading
                ? const EmptyState(
                    icon: Icons.school_outlined, title: 'No materials found')
                : ListView.builder(
                    padding: const EdgeInsets.all(12),
                    itemCount: prov.materials.length,
                    itemBuilder: (ctx, i) {
                      final m = prov.materials[i];
                      final progress = prov.myProgress
                          .where((p) => p.materialId == m.id)
                          .firstOrNull;
                      return _MaterialCard(
                          material: m, progress: progress);
                    },
                  ),
          ),
        ),
      ]),
    );
  }
}

class _MaterialCard extends StatelessWidget {
  final LearningMaterial material;
  final LearningProgress? progress;
  const _MaterialCard({required this.material, this.progress});

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => Navigator.pushNamed(context, '/material_detail',
              arguments: material),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(children: [
              Container(
                width: 52,
                height: 52,
                decoration: BoxDecoration(
                  color: material.categoryColor.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(material.typeIcon,
                    color: material.categoryColor, size: 28),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(material.title,
                      style: const TextStyle(
                          fontWeight: FontWeight.bold, fontSize: 14),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis),
                  const SizedBox(height: 3),
                  Row(children: [
                    StatusChip(
                        label: material.category.replaceAll('_', ' '),
                        color: material.categoryColor),
                    const SizedBox(width: 6),
                    if (material.durationMinutes != null)
                      Text('${material.durationMinutes} min',
                          style: const TextStyle(fontSize: 11, color: kTextMid)),
                  ]),
                  if (progress != null) ...[
                    const SizedBox(height: 6),
                    LinearProgressIndicator(
                      value: progress!.progressPercent / 100,
                      backgroundColor: kBackground,
                      color: kPrimary,
                    ),
                    Text('${progress!.progressPercent}% complete',
                        style: const TextStyle(fontSize: 10, color: kTextMid)),
                  ],
                ]),
              ),
            ]),
          ),
        ),
      );
}
