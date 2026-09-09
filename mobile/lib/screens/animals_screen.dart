import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../models/farm_model.dart';
import '../providers/farm_provider.dart';
import '../shared/widgets.dart';

class AnimalsScreen extends StatefulWidget {
  const AnimalsScreen({super.key});
  @override
  State<AnimalsScreen> createState() => _AnimalsScreenState();
}

class _AnimalsScreenState extends State<AnimalsScreen> {
  int? _farmIdFilter;
  String? _farmNameFilter;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final args = ModalRoute.of(context)?.settings.arguments;
      if (args is Map) {
        _farmIdFilter = args['farm_id'];
        _farmNameFilter = args['farm_name'];
      }
      context.read<FarmProvider>().loadAnimals(
            farmId: _farmIdFilter?.toString(),
          );
      context.read<FarmProvider>().loadFarms();
    });
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<FarmProvider>();
    final title = _farmNameFilter != null ? '${_farmNameFilter!} — Animals' : 'My Animals';

    return Scaffold(
      appBar: AppBar(title: Text(title)),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: prov.farms.isEmpty
            ? () => ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Create a farm first')))
            : () => _showAnimalForm(context, prov.farms),
        icon: const Icon(Icons.add),
        label: const Text('Add Animal'),
      ),
      body: LoadingOverlay(
        loading: prov.loading,
        child: prov.animals.isEmpty && !prov.loading
            ? EmptyState(
                icon: Icons.pets_outlined,
                title: 'No animals yet',
                subtitle: 'Add your first animal record',
                action: prov.farms.isEmpty
                    ? OutlinedButton(
                        onPressed: () => Navigator.pushNamed(context, '/farms'),
                        child: const Text('Add a Farm First'))
                    : ElevatedButton(
                        onPressed: () => _showAnimalForm(context, prov.farms),
                        child: const Text('Add Animal')),
              )
            : ListView.builder(
                padding: const EdgeInsets.all(12),
                itemCount: prov.animals.length,
                itemBuilder: (ctx, i) =>
                    _AnimalCard(animal: prov.animals[i]),
              ),
      ),
    );
  }
}

class _AnimalCard extends StatelessWidget {
  final AnimalModel animal;
  const _AnimalCard({required this.animal});

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          leading: CircleAvatar(
            backgroundColor: kPrimary.withOpacity(0.1),
            child: Text(animal.speciesIcon, style: const TextStyle(fontSize: 22)),
          ),
          title: Text(animal.displayName,
              style: const TextStyle(fontWeight: FontWeight.bold)),
          subtitle: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${animal.species}${animal.breed != null ? " • ${animal.breed}" : ""}',
                  style: const TextStyle(fontSize: 12, color: kTextMid)),
              if (animal.farmName != null)
                Row(children: [
                  const Icon(Icons.home_work, size: 11, color: kTextMid),
                  const SizedBox(width: 2),
                  Text(animal.farmName!, style: const TextStyle(fontSize: 11, color: kTextMid)),
                ]),
            ],
          ),
          trailing: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              StatusChip(
                label: animal.status,
                color: animal.status == 'active' ? kPrimary : const Color(0xFF757575),
              ),
            ],
          ),
          onTap: () => Navigator.pushNamed(context, '/animal_detail',
              arguments: animal),
        ),
      );
}

void _showAnimalForm(BuildContext context, List<FarmModel> farms, {AnimalModel? animal}) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (ctx) => _AnimalForm(farms: farms, animal: animal),
  );
}

class _AnimalForm extends StatefulWidget {
  final List<FarmModel> farms;
  final AnimalModel? animal;
  const _AnimalForm({required this.farms, this.animal});
  @override
  State<_AnimalForm> createState() => _AnimalFormState();
}

class _AnimalFormState extends State<_AnimalForm> {
  final _form = GlobalKey<FormState>();
  late final _nameCtrl = TextEditingController(text: widget.animal?.name);
  late final _tagCtrl = TextEditingController(text: widget.animal?.tagId);
  late final _breedCtrl = TextEditingController(text: widget.animal?.breed);
  late final _weightCtrl = TextEditingController(text: widget.animal?.weightKg?.toString());
  int? _farmId;
  String _species = 'cattle';
  String _sex = 'unknown';
  bool _saving = false;

  final _species_ = ['cattle', 'sheep', 'goat', 'poultry', 'pig', 'horse', 'other'];
  final _sexes = ['male', 'female', 'unknown'];

  @override
  void initState() {
    super.initState();
    _farmId = widget.animal?.farmId ?? widget.farms.first.id;
    _species = widget.animal?.species ?? 'cattle';
    _sex = widget.animal?.sex ?? 'unknown';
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
            Text(widget.animal == null ? 'Add Animal' : 'Edit Animal',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 16),
            DropdownButtonFormField<int>(
              value: _farmId,
              decoration: const InputDecoration(labelText: 'Farm *'),
              items: widget.farms.map((f) =>
                  DropdownMenuItem(value: f.id, child: Text(f.name))).toList(),
              onChanged: (v) => setState(() => _farmId = v),
              validator: (v) => v == null ? 'Select a farm' : null,
            ),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  value: _species,
                  decoration: const InputDecoration(labelText: 'Species *'),
                  items: _species_.map((s) =>
                      DropdownMenuItem(value: s, child: Text(s))).toList(),
                  onChanged: (v) => setState(() => _species = v!),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: DropdownButtonFormField<String>(
                  value: _sex,
                  decoration: const InputDecoration(labelText: 'Sex'),
                  items: _sexes.map((s) =>
                      DropdownMenuItem(value: s, child: Text(s))).toList(),
                  onChanged: (v) => setState(() => _sex = v!),
                ),
              ),
            ]),
            const SizedBox(height: 12),
            TextFormField(
              controller: _nameCtrl,
              decoration: const InputDecoration(labelText: 'Name / Identifier'),
            ),
            const SizedBox(height: 12),
            Row(children: [
              Expanded(child: TextFormField(
                controller: _tagCtrl,
                decoration: const InputDecoration(labelText: 'Tag / Ear ID'),
              )),
              const SizedBox(width: 10),
              Expanded(child: TextFormField(
                controller: _breedCtrl,
                decoration: const InputDecoration(labelText: 'Breed'),
              )),
            ]),
            const SizedBox(height: 12),
            TextFormField(
              controller: _weightCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Weight (kg)'),
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _saving ? null : _save,
                child: _saving
                    ? const SizedBox(height: 20, width: 20,
                        child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : Text(widget.animal == null ? 'Add Animal' : 'Save'),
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
    final body = <String, dynamic>{
      'farm_id': _farmId,
      'species': _species,
      'sex': _sex,
      if (_nameCtrl.text.isNotEmpty) 'name': _nameCtrl.text.trim(),
      if (_tagCtrl.text.isNotEmpty) 'tag_id': _tagCtrl.text.trim(),
      if (_breedCtrl.text.isNotEmpty) 'breed': _breedCtrl.text.trim(),
      if (_weightCtrl.text.isNotEmpty) 'weight_kg': double.tryParse(_weightCtrl.text),
    };
    bool ok;
    if (widget.animal == null) {
      ok = await prov.createAnimal(body) != null;
    } else {
      ok = await prov.updateAnimal(widget.animal!.id, body);
    }
    if (!mounted) return;
    setState(() => _saving = false);
    if (ok) Navigator.pop(context);
  }
}
