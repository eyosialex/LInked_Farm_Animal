import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../core/theme.dart';
import '../models/job_model.dart';
import '../providers/job_provider.dart';
import '../providers/auth_provider.dart';
import '../shared/widgets.dart';

class JobsScreen extends StatefulWidget {
  const JobsScreen({super.key});
  @override
  State<JobsScreen> createState() => _JobsScreenState();
}

class _JobsScreenState extends State<JobsScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabs;

  @override
  void initState() {
    super.initState();
    _tabs = TabController(length: 3, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<JobProvider>().loadJobs();
      context.read<JobProvider>().loadMyJobs();
      context.read<JobProvider>().loadMyApplications();
    });
  }

  @override
  void dispose() {
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Farm Jobs'),
        bottom: TabBar(
          controller: _tabs,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          indicatorColor: Colors.white,
          tabs: const [
            Tab(text: 'Browse'),
            Tab(text: 'My Posts'),
            Tab(text: 'Applied'),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showPostJobSheet(context),
        icon: const Icon(Icons.add),
        label: const Text('Post Job'),
      ),
      body: TabBarView(
        controller: _tabs,
        children: [
          _BrowseTab(),
          _MyJobsTab(),
          _ApplicationsTab(),
        ],
      ),
    );
  }
}

class _BrowseTab extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final prov = context.watch<JobProvider>();
    if (prov.loading) return const Center(child: CircularProgressIndicator(color: kPrimary));
    if (prov.jobs.isEmpty) return const EmptyState(icon: Icons.work_outline, title: 'No jobs found');
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: prov.jobs.length,
      itemBuilder: (ctx, i) => _JobCard(job: prov.jobs[i]),
    );
  }
}

class _MyJobsTab extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final prov = context.watch<JobProvider>();
    if (prov.myJobs.isEmpty) {
      return EmptyState(
        icon: Icons.work_outline,
        title: 'No job posts yet',
        action: ElevatedButton(
          onPressed: () => _showPostJobSheet(context),
          child: const Text('Post a Job'),
        ),
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: prov.myJobs.length,
      itemBuilder: (ctx, i) => _JobCard(job: prov.myJobs[i], isOwner: true),
    );
  }
}

class _ApplicationsTab extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final apps = context.watch<JobProvider>().myApplications;
    if (apps.isEmpty) return const EmptyState(icon: Icons.send, title: 'No applications yet');
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: apps.length,
      itemBuilder: (_, i) {
        final app = apps[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 8),
          child: ListTile(
            title: Text(app.jobTitle ?? 'Job #${app.jobId}',
                style: const TextStyle(fontWeight: FontWeight.bold)),
            subtitle: app.jobLocation != null
                ? Text(app.jobLocation!, style: const TextStyle(fontSize: 12))
                : null,
            trailing: StatusChip(label: app.status, color: app.statusColor),
          ),
        );
      },
    );
  }
}

class _JobCard extends StatelessWidget {
  final FarmJob job;
  final bool isOwner;
  const _JobCard({required this.job, this.isOwner = false});

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () =>
              Navigator.pushNamed(context, '/job_detail', arguments: job),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(
                    child: Text(job.title,
                        style: const TextStyle(
                            fontWeight: FontWeight.bold, fontSize: 15))),
                StatusChip(label: job.jobTypeLabel, color: job.typeColor),
              ]),
              const SizedBox(height: 6),
              if (job.location != null)
                Row(children: [
                  const Icon(Icons.location_on, size: 13, color: kTextMid),
                  const SizedBox(width: 2),
                  Text(job.location!,
                      style: const TextStyle(color: kTextMid, fontSize: 12)),
                ]),
              if (job.compensation != null)
                Row(children: [
                  const Icon(Icons.attach_money, size: 13, color: kPrimary),
                  Text(job.compensation!,
                      style: const TextStyle(color: kPrimary, fontSize: 12)),
                ]),
              const SizedBox(height: 8),
              Text(job.description,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 13, color: kTextMid)),
            ]),
          ),
        ),
      );
}

void _showPostJobSheet(BuildContext context) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (_) => const _PostJobForm(),
  );
}

class _PostJobForm extends StatefulWidget {
  const _PostJobForm();
  @override
  State<_PostJobForm> createState() => _PostJobFormState();
}

class _PostJobFormState extends State<_PostJobForm> {
  final _form = GlobalKey<FormState>();
  final _titleCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  final _locationCtrl = TextEditingController();
  final _compCtrl = TextEditingController();
  String _type = 'full_time';
  bool _saving = false;

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(
            bottom: MediaQuery.of(context).viewInsets.bottom,
            left: 20, right: 20, top: 20),
        child: Form(
          key: _form,
          child: SingleChildScrollView(
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Text('Post a Job',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              TextFormField(
                controller: _titleCtrl,
                decoration: const InputDecoration(labelText: 'Job Title *'),
                validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _descCtrl,
                decoration: const InputDecoration(labelText: 'Description *', alignLabelWithHint: true),
                maxLines: 3,
                validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
              ),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextFormField(
                  controller: _locationCtrl,
                  decoration: const InputDecoration(labelText: 'Location'),
                )),
                const SizedBox(width: 10),
                Expanded(child: DropdownButtonFormField<String>(
                  value: _type,
                  decoration: const InputDecoration(labelText: 'Type'),
                  items: ['full_time', 'part_time', 'contract', 'seasonal']
                      .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                      .toList(),
                  onChanged: (v) => setState(() => _type = v!),
                )),
              ]),
              const SizedBox(height: 12),
              TextFormField(
                controller: _compCtrl,
                decoration: const InputDecoration(labelText: 'Compensation'),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _saving ? null : _save,
                  child: const Text('Post Job'),
                ),
              ),
              const SizedBox(height: 12),
            ]),
          ),
        ),
      );

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _saving = true);
    final job = await context.read<JobProvider>().createJob({
      'title': _titleCtrl.text.trim(),
      'description': _descCtrl.text.trim(),
      'location': _locationCtrl.text.trim(),
      'job_type': _type,
      'compensation': _compCtrl.text.trim(),
    });
    if (!mounted) return;
    setState(() => _saving = false);
    if (job != null) Navigator.pop(context);
  }
}
