import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/theme.dart';
import '../models/learning_model.dart';
import '../providers/learning_provider.dart';
import '../shared/widgets.dart';

class MaterialDetailScreen extends StatefulWidget {
  const MaterialDetailScreen({super.key});
  @override
  State<MaterialDetailScreen> createState() => _MaterialDetailScreenState();
}

class _MaterialDetailScreenState extends State<MaterialDetailScreen> {
  LearningProgress? _progress;

  @override
  Widget build(BuildContext context) {
    final material = ModalRoute.of(context)!.settings.arguments as LearningMaterial;
    final prov = context.watch<LearningProvider>();
    _progress = prov.myProgress
        .where((p) => p.materialId == material.id)
        .firstOrNull;

    return Scaffold(
      appBar: AppBar(title: Text(material.title)),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Icon(material.typeIcon, color: material.categoryColor, size: 28),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(material.title,
                        style: const TextStyle(
                            fontSize: 18, fontWeight: FontWeight.bold)),
                  ),
                ]),
                const SizedBox(height: 10),
                Wrap(spacing: 8, children: [
                  StatusChip(
                      label: material.category.replaceAll('_', ' '),
                      color: material.categoryColor),
                  StatusChip(
                      label: material.contentType,
                      color: kPrimary),
                  if (!material.isFree)
                    const StatusChip(label: 'PAID', color: Color(0xFFF57C00)),
                ]),
                if (material.authorName != null) ...[
                  const SizedBox(height: 8),
                  InfoRow(icon: Icons.person, label: 'Author', value: material.authorName!),
                ],
                if (material.durationMinutes != null)
                  InfoRow(icon: Icons.timer, label: 'Duration',
                      value: '${material.durationMinutes} min'),
                if (material.description != null) ...[
                  const SizedBox(height: 10),
                  Text(material.description!,
                      style: const TextStyle(color: kTextMid)),
                ],
              ]),
            ),
          ),
          // Progress section
          if (_progress != null) ...[
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [
                    const Text('Your Progress',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    const Spacer(),
                    Text('${_progress!.progressPercent}%',
                        style: const TextStyle(
                            color: kPrimary, fontWeight: FontWeight.bold)),
                  ]),
                  const SizedBox(height: 8),
                  LinearProgressIndicator(
                    value: _progress!.progressPercent / 100,
                    backgroundColor: kBackground,
                    color: kPrimary,
                    minHeight: 8,
                  ),
                  if (_progress!.status == 'completed') ...[
                    const SizedBox(height: 6),
                    const Row(children: [
                      Icon(Icons.check_circle, color: kPrimary, size: 16),
                      SizedBox(width: 4),
                      Text('Completed!',
                          style: TextStyle(color: kPrimary, fontWeight: FontWeight.bold)),
                    ]),
                  ],
                ]),
              ),
            ),
          ],
          const SizedBox(height: 16),
          // Content body
          if (material.contentBody != null) ...[
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Text(material.contentBody!,
                    style: const TextStyle(fontSize: 15, height: 1.6)),
              ),
            ),
          ],
          const SizedBox(height: 16),
          // External link
          if (material.contentUrl != null)
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                icon: const Icon(Icons.open_in_new),
                label: const Text('Open Content'),
                onPressed: () async {
                  final uri = Uri.tryParse(material.contentUrl!);
                  if (uri != null && await canLaunchUrl(uri)) {
                    await launchUrl(uri, mode: LaunchMode.externalApplication);
                  }
                },
              ),
            ),
          const SizedBox(height: 12),
          // Track progress buttons
          Row(children: [
            Expanded(
              child: OutlinedButton(
                onPressed: () => _updateProgress(context, material.id, 50),
                child: const Text('Mark 50%'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: ElevatedButton.icon(
                icon: const Icon(Icons.check),
                label: const Text('Mark Done'),
                onPressed: () => _updateProgress(context, material.id, 100),
              ),
            ),
          ]),
        ]),
      ),
    );
  }

  Future<void> _updateProgress(BuildContext context, int id, int pct) async {
    await context.read<LearningProvider>().updateProgress(id, pct);
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Progress updated to $pct%')));
    }
  }
}
