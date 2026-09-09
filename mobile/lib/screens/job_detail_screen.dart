import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../models/job_model.dart';
import '../providers/job_provider.dart';
import '../shared/widgets.dart';

class JobDetailScreen extends StatefulWidget {
  const JobDetailScreen({super.key});
  @override
  State<JobDetailScreen> createState() => _JobDetailScreenState();
}

class _JobDetailScreenState extends State<JobDetailScreen> {
  List<JobApplication> _applications = [];
  bool _loadingApps = false;

  @override
  Widget build(BuildContext context) {
    final job = ModalRoute.of(context)!.settings.arguments as FarmJob;
    return Scaffold(
      appBar: AppBar(title: Text(job.title)),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Expanded(
                      child: Text(job.title,
                          style: const TextStyle(
                              fontSize: 20, fontWeight: FontWeight.bold))),
                  StatusChip(label: job.status, color: job.status == 'open' ? kPrimary : kTextMid),
                ]),
                const SizedBox(height: 8),
                StatusChip(label: job.jobTypeLabel, color: job.typeColor),
                const SizedBox(height: 12),
                if (job.location != null)
                  InfoRow(icon: Icons.location_on, label: 'Location', value: job.location!),
                if (job.compensation != null)
                  InfoRow(icon: Icons.attach_money, label: 'Pay', value: job.compensation!),
                if (job.duration != null)
                  InfoRow(icon: Icons.timer, label: 'Duration', value: job.duration!),
                if (job.applicationDeadline != null)
                  InfoRow(
                      icon: Icons.calendar_today,
                      label: 'Deadline',
                      value: job.applicationDeadline!.split('T').first),
                if (job.posterName != null)
                  InfoRow(icon: Icons.person, label: 'Posted by', value: job.posterName!),
              ]),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Description',
                    style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                const SizedBox(height: 8),
                Text(job.description),
                if (job.requiredSkills.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  const Text('Required Skills',
                      style: TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: job.requiredSkills
                        .map((s) => Chip(label: Text(s, style: const TextStyle(fontSize: 12))))
                        .toList(),
                  ),
                ],
              ]),
            ),
          ),
          const SizedBox(height: 20),
          if (job.status == 'open') ...[
            SizedBox(
              width: double.infinity,
              child: ElevatedButton.icon(
                icon: const Icon(Icons.send),
                label: const Text('Apply for this Job'),
                onPressed: () => _showApplySheet(context, job.id),
              ),
            ),
          ],
        ]),
      ),
    );
  }
}

void _showApplySheet(BuildContext context, int jobId) {
  final _msgCtrl = TextEditingController();
  final _expCtrl = TextEditingController();
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx2, ss) {
        bool saving = false;
        return Padding(
          padding: EdgeInsets.only(
              bottom: MediaQuery.of(ctx2).viewInsets.bottom,
              left: 20, right: 20, top: 20),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Text('Apply for Job',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            TextField(
              controller: _msgCtrl,
              decoration: const InputDecoration(
                  labelText: 'Cover message', alignLabelWithHint: true),
              maxLines: 3,
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _expCtrl,
              decoration: const InputDecoration(labelText: 'Relevant experience'),
              maxLines: 2,
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: saving
                    ? null
                    : () async {
                        ss(() => saving = true);
                        final ok = await ctx2.read<JobProvider>().applyForJob(jobId, {
                          if (_msgCtrl.text.isNotEmpty)
                            'cover_message': _msgCtrl.text.trim(),
                          if (_expCtrl.text.isNotEmpty)
                            'experience': _expCtrl.text.trim(),
                        });
                        if (ctx2.mounted) {
                          Navigator.pop(ctx2);
                          if (ok) {
                            ScaffoldMessenger.of(ctx2).showSnackBar(
                                const SnackBar(content: Text('Application submitted!')));
                          }
                        }
                      },
                child: const Text('Submit Application'),
              ),
            ),
            const SizedBox(height: 12),
          ]),
        );
      },
    ),
  );
}
