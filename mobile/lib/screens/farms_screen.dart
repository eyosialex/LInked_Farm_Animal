import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../models/farm_model.dart';
import '../providers/farm_provider.dart';
import '../shared/widgets.dart';

class FarmsScreen extends StatefulWidget {
  const FarmsScreen({super.key});
  @override
  State<FarmsScreen> createState() => _FarmsScreenState();
}

class _FarmsScreenState extends State<FarmsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback(
        (_) => context.read<FarmProvider>().loadFarms());
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<FarmProvider>();
    return Scaffold(
      appBar: AppBar(title: const Text('My Farms')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _showFarmForm(context),
        icon: const Icon(Icons.add),
        label: const Text('Add Farm'),
      ),
      body: LoadingOverlay(
        loading: prov.loading,
        child: prov.farms.isEmpty && !prov.loading
            ? EmptyState(
                icon: Icons.home_work_outlined,
                title: 'No farms yet',
                subtitle: 'Add your first farm to get started',
                action: ElevatedButton(
                  onPressed: () => _showFarmForm(context),
                  child: const Text('Add Farm'),
                ),
              )
            : ListView.builder(
                padding: const EdgeInsets.all(12),
                itemCount: prov.farms.length,
                itemBuilder: (ctx, i) => _FarmCard(farm: prov.farms[i]),
              ),
      ),
    );
  }
}

class _FarmCard extends StatelessWidget {
  final FarmModel farm;
  const _FarmCard({required this.farm});

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: ListTile(
          contentPadding: const EdgeInsets.all(12),
          leading: CircleAvatar(
            backgroundColor: kPrimary.withOpacity(0.1),
            child: const Icon(Icons.home_work, color: kPrimary),
          ),
          title: Text(farm.name,
              style: const TextStyle(fontWeight: FontWeight.bold)),
          subtitle: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (farm.farmType != null)
                Text(farm.farmType!.toUpperCase(),
                    style: const TextStyle(
                        color: kPrimary, fontSize: 11, fontWeight: FontWeight.w600)),
              if (farm.location != null)
                Row(children: [
                  const Icon(Icons.location_on, size: 12, color: kTextMid),
                  const SizedBox(width: 2),
                  Text(farm.location!,
                      style: const TextStyle(color: kTextMid, fontSize: 12)),
                ]),
            ],
          ),
          trailing: PopupMenuButton<String>(
            onSelected: (v) async {
              if (v == 'edit') {
                _showFarmForm(context, farm: farm);
              } else if (v == 'delete') {
                final ok = await showConfirmDialog(context,
                    title: 'Delete Farm',
                    content:
                        'Delete "${farm.name}"? All animals in this farm will also be deleted.');
                if (ok && context.mounted) {
                  context.read<FarmProvider>().deleteFarm(farm.id);
                }
              }
            },
            itemBuilder: (_) => [
              const PopupMenuItem(value: 'edit', child: Text('Edit')),
              const PopupMenuItem(
                  value: 'delete',
                  child: Text('Delete', style: TextStyle(color: Color(0xFFD32F2F)))),
            ],
          ),
          onTap: () => Navigator.pushNamed(context, '/animals',
              arguments: {'farm_id': farm.id, 'farm_name': farm.name}),
        ),
      );
}

void _showFarmForm(BuildContext context, {FarmModel? farm}) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (ctx) => _FarmForm(farm: farm),
  );
}

class _FarmForm extends StatefulWidget {
  final FarmModel? farm;
  const _FarmForm({this.farm});
  @override
  State<_FarmForm> createState() => _FarmFormState();
}

class _FarmFormState extends State<_FarmForm> {
  final _form = GlobalKey<FormState>();
  late final _nameCtrl = TextEditingController(text: widget.farm?.name);
  late final _locationCtrl = TextEditingController(text: widget.farm?.location);
  late final _notesCtrl = TextEditingController(text: widget.farm?.notes);
  String? _type = 'mixed';
  bool _saving = false;

  final _types = ['cattle', 'sheep', 'goat', 'poultry', 'mixed', 'other'];

  @override
  void initState() {
    super.initState();
    _type = widget.farm?.farmType ?? 'mixed';
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
          bottom: MediaQuery.of(context).viewInsets.bottom,
          left: 20, right: 20, top: 20),
      child: Form(
        key: _form,
        child: SingleChildScrollView(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Text(widget.farm == null ? 'Add Farm' : 'Edit Farm',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            TextFormField(
              controller: _nameCtrl,
              decoration: const InputDecoration(labelText: 'Farm Name *'),
              validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              value: _type,
              decoration: const InputDecoration(labelText: 'Farm Type'),
              items: _types.map((t) => DropdownMenuItem(value: t, child: Text(t))).toList(),
              onChanged: (v) => setState(() => _type = v),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _locationCtrl,
              decoration: const InputDecoration(labelText: 'Location'),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _notesCtrl,
              decoration: const InputDecoration(labelText: 'Notes'),
              maxLines: 2,
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _saving ? null : _save,
                child: _saving
                    ? const SizedBox(height: 20, width: 20,
                        child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : Text(widget.farm == null ? 'Create Farm' : 'Save Changes'),
              ),
            ),
            const SizedBox(height: 12),
          ]),
        ),
      ),
    );
  }

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    setState(() => _saving = true);
    final prov = context.read<FarmProvider>();
    final body = {
      'name': _nameCtrl.text.trim(),
      'farm_type': _type,
      'location': _locationCtrl.text.trim(),
      'notes': _notesCtrl.text.trim(),
    };
    bool ok;
    if (widget.farm == null) {
      ok = await prov.createFarm(body) != null;
    } else {
      ok = await prov.updateFarm(widget.farm!.id, body);
    }
    if (!mounted) return;
    setState(() => _saving = false);
    if (ok) Navigator.pop(context);
  }
}
