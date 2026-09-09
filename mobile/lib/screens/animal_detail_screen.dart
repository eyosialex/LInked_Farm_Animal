import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../core/theme.dart';
import '../models/farm_model.dart';
import '../providers/farm_provider.dart';
import '../shared/widgets.dart';

class AnimalDetailScreen extends StatefulWidget {
  const AnimalDetailScreen({super.key});
  @override
  State<AnimalDetailScreen> createState() => _AnimalDetailScreenState();
}

class _AnimalDetailScreenState extends State<AnimalDetailScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabs;
  late AnimalModel _animal;
  List<HealthRecord> _health = [];
  List<FeedRecord> _feed = [];
  bool _loadingRecords = false;

  @override
  void initState() {
    super.initState();
    _tabs = TabController(length: 3, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _animal = ModalRoute.of(context)!.settings.arguments as AnimalModel;
      _loadRecords();
      setState(() {});
    });
  }

  Future<void> _loadRecords() async {
    setState(() => _loadingRecords = true);
    final prov = context.read<FarmProvider>();
    _health = await prov.loadHealthRecords(_animal.id);
    _feed = await prov.loadFeedRecords(_animal.id);
    if (mounted) setState(() => _loadingRecords = false);
  }

  @override
  void dispose() {
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // animal might not be set yet on first frame
    if (ModalRoute.of(context)?.settings.arguments == null) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final animal = ModalRoute.of(context)!.settings.arguments as AnimalModel;

    return Scaffold(
      appBar: AppBar(
        title: Text(animal.displayName),
        actions: [
          IconButton(
            icon: const Icon(Icons.edit_outlined),
            onPressed: () {
              final farms = context.read<FarmProvider>().farms;
              if (farms.isEmpty) return;
              showModalBottomSheet(
                context: context,
                isScrollControlled: true,
                builder: (_) => _EditAnimalSheet(animal: animal, farms: farms),
              );
            },
          ),
        ],
        bottom: TabBar(
          controller: _tabs,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          indicatorColor: Colors.white,
          tabs: const [
            Tab(text: 'Info'),
            Tab(text: 'Health'),
            Tab(text: 'Feed'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabs,
        children: [
          _InfoTab(animal: animal),
          _HealthTab(records: _health, loading: _loadingRecords, animalId: animal.id,
              onAdded: _loadRecords),
          _FeedTab(records: _feed, loading: _loadingRecords, animalId: animal.id,
              onAdded: _loadRecords),
        ],
      ),
    );
  }
}

// ─── Info ─────────────────────────────────────────────────────
class _InfoTab extends StatelessWidget {
  final AnimalModel animal;
  const _InfoTab({required this.animal});

  @override
  Widget build(BuildContext context) => ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                Text(animal.speciesIcon, style: const TextStyle(fontSize: 56)),
                const SizedBox(height: 8),
                Text(animal.displayName,
                    style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                StatusChip(
                  label: animal.status,
                  color: animal.status == 'active' ? kPrimary : kTextMid,
                ),
              ]),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                if (animal.farmName != null)
                  InfoRow(icon: Icons.home_work, label: 'Farm', value: animal.farmName!),
                InfoRow(icon: Icons.category, label: 'Species', value: animal.species),
                if (animal.breed != null)
                  InfoRow(icon: Icons.info_outline, label: 'Breed', value: animal.breed!),
                if (animal.sex != null)
                  InfoRow(icon: Icons.transgender, label: 'Sex', value: animal.sex!),
                if (animal.tagId != null)
                  InfoRow(icon: Icons.label, label: 'Tag ID', value: animal.tagId!),
                if (animal.weightKg != null)
                  InfoRow(icon: Icons.scale, label: 'Weight',
                      value: '${animal.weightKg} kg'),
                if (animal.birthDate != null)
                  InfoRow(icon: Icons.cake, label: 'Birth Date',
                      value: animal.birthDate!.split('T').first),
                if (animal.notes != null)
                  InfoRow(icon: Icons.notes, label: 'Notes', value: animal.notes!),
              ]),
            ),
          ),
        ],
      );
}

// ─── Health tab ───────────────────────────────────────────────
class _HealthTab extends StatelessWidget {
  final List<HealthRecord> records;
  final bool loading;
  final int animalId;
  final VoidCallback onAdded;
  const _HealthTab(
      {required this.records, required this.loading, required this.animalId, required this.onAdded});

  @override
  Widget build(BuildContext context) {
    if (loading) return const Center(child: CircularProgressIndicator(color: kPrimary));
    return Column(children: [
      Expanded(
        child: records.isEmpty
            ? const EmptyState(icon: Icons.health_and_safety, title: 'No health records')
            : ListView.separated(
                padding: const EdgeInsets.all(12),
                separatorBuilder: (_, __) => const Divider(height: 1),
                itemCount: records.length,
                itemBuilder: (_, i) {
                  final r = records[i];
                  return ListTile(
                    leading: const Icon(Icons.medical_services, color: kPrimary),
                    title: Text(r.recordType.toUpperCase(),
                        style: const TextStyle(
                            fontSize: 12, fontWeight: FontWeight.bold, color: kPrimary)),
                    subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(r.description),
                      if (r.recordDate != null)
                        Text(r.recordDate!.split('T').first,
                            style: const TextStyle(fontSize: 11, color: kTextMid)),
                    ]),
                  );
                },
              ),
      ),
      Padding(
        padding: const EdgeInsets.all(12),
        child: SizedBox(
          width: double.infinity,
          child: ElevatedButton.icon(
            icon: const Icon(Icons.add),
            label: const Text('Add Health Record'),
            onPressed: () => _showHealthForm(context, animalId, onAdded),
          ),
        ),
      ),
    ]);
  }
}

void _showHealthForm(BuildContext context, int animalId, VoidCallback onAdded) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (_) => _HealthForm(animalId: animalId, onAdded: onAdded),
  );
}

class _HealthForm extends StatefulWidget {
  final int animalId;
  final VoidCallback onAdded;
  const _HealthForm({required this.animalId, required this.onAdded});
  @override
  State<_HealthForm> createState() => _HealthFormState();
}

class _HealthFormState extends State<_HealthForm> {
  final _form = GlobalKey<FormState>();
  String _type = 'checkup';
  final _descCtrl = TextEditingController();
  final _medCtrl = TextEditingController();
  final _byCtrl = TextEditingController();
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
              const Text('Add Health Record',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              DropdownButtonFormField<String>(
                value: _type,
                decoration: const InputDecoration(labelText: 'Record Type *'),
                items: ['vaccination', 'treatment', 'checkup', 'diagnosis', 'surgery', 'other']
                    .map((t) => DropdownMenuItem(value: t, child: Text(t)))
                    .toList(),
                onChanged: (v) => setState(() => _type = v!),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _descCtrl,
                decoration: const InputDecoration(labelText: 'Description *'),
                maxLines: 2,
                validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _medCtrl,
                decoration: const InputDecoration(labelText: 'Medication (optional)'),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _byCtrl,
                decoration: const InputDecoration(labelText: 'Administered by'),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _saving ? null : _save,
                  child: const Text('Save Record'),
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
    final rec = await context.read<FarmProvider>().createHealthRecord(
          widget.animalId,
          {
            'record_type': _type,
            'description': _descCtrl.text.trim(),
            if (_medCtrl.text.isNotEmpty) 'medication': _medCtrl.text.trim(),
            if (_byCtrl.text.isNotEmpty) 'administered_by': _byCtrl.text.trim(),
          },
        );
    if (!mounted) return;
    setState(() => _saving = false);
    if (rec != null) {
      widget.onAdded();
      Navigator.pop(context);
    }
  }
}

// ─── Feed tab ─────────────────────────────────────────────────
class _FeedTab extends StatelessWidget {
  final List<FeedRecord> records;
  final bool loading;
  final int animalId;
  final VoidCallback onAdded;
  const _FeedTab(
      {required this.records, required this.loading, required this.animalId, required this.onAdded});

  @override
  Widget build(BuildContext context) {
    if (loading) return const Center(child: CircularProgressIndicator(color: kPrimary));
    return Column(children: [
      Expanded(
        child: records.isEmpty
            ? const EmptyState(icon: Icons.grass, title: 'No feed records')
            : ListView.separated(
                padding: const EdgeInsets.all(12),
                separatorBuilder: (_, __) => const Divider(height: 1),
                itemCount: records.length,
                itemBuilder: (_, i) {
                  final r = records[i];
                  return ListTile(
                    leading: const Icon(Icons.grass, color: kPrimary),
                    title: Text(r.feedType),
                    subtitle: Text(
                      '${r.quantityKg != null ? "${r.quantityKg} kg • " : ""}${r.frequency ?? ""}',
                      style: const TextStyle(fontSize: 12),
                    ),
                    trailing: r.feedDate != null
                        ? Text(r.feedDate!.split('T').first,
                            style: const TextStyle(fontSize: 11, color: kTextMid))
                        : null,
                  );
                },
              ),
      ),
      Padding(
        padding: const EdgeInsets.all(12),
        child: SizedBox(
          width: double.infinity,
          child: ElevatedButton.icon(
            icon: const Icon(Icons.add),
            label: const Text('Add Feed Record'),
            onPressed: () => _showFeedForm(context, animalId, onAdded),
          ),
        ),
      ),
    ]);
  }
}

void _showFeedForm(BuildContext context, int animalId, VoidCallback onAdded) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (_) => _FeedForm(animalId: animalId, onAdded: onAdded),
  );
}

class _FeedForm extends StatefulWidget {
  final int animalId;
  final VoidCallback onAdded;
  const _FeedForm({required this.animalId, required this.onAdded});
  @override
  State<_FeedForm> createState() => _FeedFormState();
}

class _FeedFormState extends State<_FeedForm> {
  final _form = GlobalKey<FormState>();
  final _typeCtrl = TextEditingController();
  final _qtyCtrl = TextEditingController();
  final _freqCtrl = TextEditingController();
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
              const Text('Add Feed Record',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              TextFormField(
                controller: _typeCtrl,
                decoration: const InputDecoration(labelText: 'Feed Type *'),
                validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
              ),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(child: TextFormField(
                  controller: _qtyCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Quantity (kg)'),
                )),
                const SizedBox(width: 10),
                Expanded(child: TextFormField(
                  controller: _freqCtrl,
                  decoration: const InputDecoration(labelText: 'Frequency'),
                )),
              ]),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _saving ? null : _save,
                  child: const Text('Save'),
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
    final rec = await context.read<FarmProvider>().createFeedRecord(
          widget.animalId,
          {
            'feed_type': _typeCtrl.text.trim(),
            if (_qtyCtrl.text.isNotEmpty) 'quantity_kg': double.tryParse(_qtyCtrl.text),
            if (_freqCtrl.text.isNotEmpty) 'frequency': _freqCtrl.text.trim(),
          },
        );
    if (!mounted) return;
    setState(() => _saving = false);
    if (rec != null) {
      widget.onAdded();
      Navigator.pop(context);
    }
  }
}

// ─── Edit animal bottom sheet ─────────────────────────────────
class _EditAnimalSheet extends StatefulWidget {
  final AnimalModel animal;
  final List<FarmModel> farms;
  const _EditAnimalSheet({required this.animal, required this.farms});
  @override
  State<_EditAnimalSheet> createState() => _EditAnimalSheetState();
}

class _EditAnimalSheetState extends State<_EditAnimalSheet> {
  final _form = GlobalKey<FormState>();
  late final _nameCtrl = TextEditingController(text: widget.animal.name);
  late final _weightCtrl = TextEditingController(text: widget.animal.weightKg?.toString());
  late String _status;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _status = widget.animal.status;
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(
            bottom: MediaQuery.of(context).viewInsets.bottom,
            left: 20, right: 20, top: 20),
        child: Form(
          key: _form,
          child: SingleChildScrollView(
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Text('Edit Animal',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              TextFormField(
                controller: _nameCtrl,
                decoration: const InputDecoration(labelText: 'Name'),
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _weightCtrl,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'Weight (kg)'),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                value: _status,
                decoration: const InputDecoration(labelText: 'Status'),
                items: ['active', 'sold', 'deceased', 'transferred']
                    .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                    .toList(),
                onChanged: (v) => setState(() => _status = v!),
              ),
              const SizedBox(height: 20),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _saving ? null : _save,
                  child: const Text('Save Changes'),
                ),
              ),
              const SizedBox(height: 12),
            ]),
          ),
        ),
      );

  Future<void> _save() async {
    setState(() => _saving = true);
    final ok = await context.read<FarmProvider>().updateAnimal(
          widget.animal.id,
          {
            if (_nameCtrl.text.isNotEmpty) 'name': _nameCtrl.text.trim(),
            if (_weightCtrl.text.isNotEmpty)
              'weight_kg': double.tryParse(_weightCtrl.text),
            'status': _status,
          },
        );
    if (!mounted) return;
    setState(() => _saving = false);
    if (ok) Navigator.pop(context);
  }
}
