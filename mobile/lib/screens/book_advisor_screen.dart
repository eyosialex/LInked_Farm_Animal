import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../models/user_model.dart';
import '../providers/advisor_provider.dart';
import '../providers/farm_provider.dart';
import '../shared/widgets.dart';

class BookAdvisorScreen extends StatefulWidget {
  const BookAdvisorScreen({super.key});
  @override
  State<BookAdvisorScreen> createState() => _BookAdvisorScreenState();
}

class _BookAdvisorScreenState extends State<BookAdvisorScreen> {
  final _form = GlobalKey<FormState>();
  String _bookingType = 'online_chat';
  final _issueCtrl = TextEditingController();
  final _locationCtrl = TextEditingController();
  DateTime? _preferredDate;
  String? _preferredTime;
  int? _selectedAnimalId;
  bool _saving = false;

  final _types = [
    ('online_chat', 'Online Chat', Icons.chat),
    ('voice_call', 'Voice Call', Icons.phone),
    ('video_call', 'Video Call', Icons.videocam),
    ('farm_visit', 'Farm Visit', Icons.directions_car),
  ];

  @override
  Widget build(BuildContext context) {
    final advisor = ModalRoute.of(context)!.settings.arguments as AdvisorProfile;
    final animals = context.watch<FarmProvider>().animals;

    return Scaffold(
      appBar: AppBar(title: Text('Book — ${advisor.fullName ?? "Advisor"}')),
      body: Form(
        key: _form,
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Consultation Type',
                style: TextStyle(fontWeight: FontWeight.bold, color: kTextMid)),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: _types.map((t) {
                final sel = _bookingType == t.$1;
                return ChoiceChip(
                  avatar: Icon(t.$3, size: 16, color: sel ? Colors.white : kPrimary),
                  label: Text(t.$2),
                  selected: sel,
                  selectedColor: kPrimary,
                  labelStyle: TextStyle(color: sel ? Colors.white : kPrimary),
                  onSelected: (_) => setState(() => _bookingType = t.$1),
                );
              }).toList(),
            ),
            const SizedBox(height: 20),
            if (animals.isNotEmpty)
              DropdownButtonFormField<int>(
                value: _selectedAnimalId,
                decoration: const InputDecoration(labelText: 'Related Animal (optional)'),
                items: [
                  const DropdownMenuItem(value: null, child: Text('No specific animal')),
                  ...animals.map((a) =>
                      DropdownMenuItem(value: a.id, child: Text(a.displayName))),
                ],
                onChanged: (v) => setState(() => _selectedAnimalId = v),
              ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _issueCtrl,
              decoration: const InputDecoration(
                  labelText: 'Describe the issue *',
                  alignLabelWithHint: true),
              maxLines: 4,
              validator: (v) => (v == null || v.isEmpty) ? 'Required' : null,
            ),
            if (_bookingType == 'farm_visit') ...[
              const SizedBox(height: 14),
              TextFormField(
                controller: _locationCtrl,
                decoration: const InputDecoration(labelText: 'Farm Location / Address'),
              ),
            ],
            const SizedBox(height: 14),
            Row(children: [
              Expanded(
                child: OutlinedButton.icon(
                  icon: const Icon(Icons.calendar_today, size: 16),
                  label: Text(_preferredDate == null
                      ? 'Pick Date'
                      : '${_preferredDate!.day}/${_preferredDate!.month}/${_preferredDate!.year}'),
                  onPressed: () async {
                    final d = await showDatePicker(
                      context: context,
                      initialDate: DateTime.now().add(const Duration(days: 1)),
                      firstDate: DateTime.now(),
                      lastDate: DateTime.now().add(const Duration(days: 60)),
                    );
                    if (d != null) setState(() => _preferredDate = d);
                  },
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  icon: const Icon(Icons.access_time, size: 16),
                  label: Text(_preferredTime ?? 'Pick Time'),
                  onPressed: () async {
                    final t = await showTimePicker(
                        context: context, initialTime: TimeOfDay.now());
                    if (t != null) {
                      setState(() =>
                          _preferredTime = t.format(context));
                    }
                  },
                ),
              ),
            ]),
            const SizedBox(height: 28),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _saving ? null : () => _submit(advisor),
                child: _saving
                    ? const SizedBox(
                        height: 20, width: 20,
                        child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                    : const Text('Confirm Booking'),
              ),
            ),
          ]),
        ),
      ),
    );
  }

  Future<void> _submit(AdvisorProfile advisor) async {
    if (!_form.currentState!.validate()) return;
    setState(() => _saving = true);
    final body = <String, dynamic>{
      'advisor_id': advisor.id,
      'booking_type': _bookingType,
      'issue_description': _issueCtrl.text.trim(),
      if (_selectedAnimalId != null) 'animal_id': _selectedAnimalId,
      if (_locationCtrl.text.isNotEmpty) 'farm_location': _locationCtrl.text.trim(),
      if (_preferredDate != null)
        'preferred_date':
            '${_preferredDate!.year}-${_preferredDate!.month.toString().padLeft(2, '0')}-${_preferredDate!.day.toString().padLeft(2, '0')}',
      if (_preferredTime != null) 'preferred_time': _preferredTime,
    };
    final booking = await context.read<AdvisorProvider>().createBooking(body);
    if (!mounted) return;
    setState(() => _saving = false);
    if (booking != null) {
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
              content: Text('Booking submitted! The advisor will confirm shortly.'),
              backgroundColor: kPrimary));
      Navigator.pushReplacementNamed(context, '/bookings');
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
              content: Text(context.read<AdvisorProvider>().lastError ?? 'Failed to book'),
              backgroundColor: const Color(0xFFD32F2F)));
    }
  }
}
