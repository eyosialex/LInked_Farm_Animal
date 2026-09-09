import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../models/user_model.dart';
import '../models/advisor_model.dart';
import '../providers/advisor_provider.dart';
import '../shared/widgets.dart';

class AdvisorsScreen extends StatefulWidget {
  const AdvisorsScreen({super.key});
  @override
  State<AdvisorsScreen> createState() => _AdvisorsScreenState();
}

class _AdvisorsScreenState extends State<AdvisorsScreen> {
  final _searchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback(
        (_) => context.read<AdvisorProvider>().loadAdvisors());
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<AdvisorProvider>();
    return Scaffold(
      appBar: AppBar(title: const Text('Find an Advisor')),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.all(12),
          child: TextField(
            controller: _searchCtrl,
            decoration: InputDecoration(
              hintText: 'Search by specialization or location...',
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _searchCtrl.text.isNotEmpty
                  ? IconButton(
                      icon: const Icon(Icons.clear),
                      onPressed: () {
                        _searchCtrl.clear();
                        context.read<AdvisorProvider>().loadAdvisors();
                        setState(() {});
                      })
                  : null,
            ),
            onChanged: (v) {
              setState(() {});
              context.read<AdvisorProvider>().loadAdvisors(location: v);
            },
          ),
        ),
        Expanded(
          child: LoadingOverlay(
            loading: prov.loading,
            child: prov.advisors.isEmpty && !prov.loading
                ? const EmptyState(
                    icon: Icons.person_search,
                    title: 'No advisors found',
                    subtitle: 'Try a different search')
                : ListView.builder(
                    padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
                    itemCount: prov.advisors.length,
                    itemBuilder: (ctx, i) =>
                        _AdvisorCard(advisor: prov.advisors[i]),
                  ),
          ),
        ),
      ]),
    );
  }
}

class _AdvisorCard extends StatelessWidget {
  final AdvisorProfile advisor;
  const _AdvisorCard({required this.advisor});

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => Navigator.pushNamed(context, '/advisor_detail',
              arguments: advisor.id),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: kPrimary.withOpacity(0.1),
                  child: Text(
                    (advisor.fullName ?? 'A').substring(0, 1).toUpperCase(),
                    style: const TextStyle(
                        color: kPrimary, fontSize: 22, fontWeight: FontWeight.bold),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Text(advisor.fullName ?? 'Advisor',
                          style: const TextStyle(
                              fontWeight: FontWeight.bold, fontSize: 16)),
                      if (advisor.isVerified) ...[
                        const SizedBox(width: 4),
                        const Icon(Icons.verified, color: kPrimary, size: 16),
                      ],
                    ]),
                    if (advisor.specialization != null)
                      Text(advisor.specialization!,
                          style: const TextStyle(color: kTextMid, fontSize: 13)),
                  ]),
                ),
                Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                  Row(children: [
                    const Icon(Icons.star, color: kAccent, size: 16),
                    Text(advisor.rating.toStringAsFixed(1),
                        style: const TextStyle(fontWeight: FontWeight.bold)),
                  ]),
                  Text('(${advisor.reviewCount})',
                      style: const TextStyle(color: kTextMid, fontSize: 11)),
                ]),
              ]),
              if (advisor.location != null) ...[
                const SizedBox(height: 8),
                Row(children: [
                  const Icon(Icons.location_on, size: 14, color: kTextMid),
                  const SizedBox(width: 2),
                  Text(advisor.location!,
                      style: const TextStyle(color: kTextMid, fontSize: 12)),
                ]),
              ],
              const SizedBox(height: 8),
              Row(children: [
                if (advisor.onlineFee > 0) ...[
                  StatusChip(
                      label: 'Online \$${advisor.onlineFee.toStringAsFixed(0)}',
                      color: kPrimary),
                  const SizedBox(width: 6),
                ],
                if (advisor.inPersonFee > 0)
                  StatusChip(
                      label: 'Visit \$${advisor.inPersonFee.toStringAsFixed(0)}',
                      color: const Color(0xFF1565C0)),
              ]),
            ]),
          ),
        ),
      );
}
