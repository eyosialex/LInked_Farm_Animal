import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../models/user_model.dart';
import '../models/advisor_model.dart';
import '../providers/advisor_provider.dart';
import '../shared/widgets.dart';

class AdvisorDetailScreen extends StatefulWidget {
  const AdvisorDetailScreen({super.key});
  @override
  State<AdvisorDetailScreen> createState() => _AdvisorDetailScreenState();
}

class _AdvisorDetailScreenState extends State<AdvisorDetailScreen> {
  AdvisorProfile? _advisor;
  List<AdvisorReview> _reviews = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      final id = ModalRoute.of(context)!.settings.arguments as int;
      final data =
          await context.read<AdvisorProvider>().getAdvisorDetail(id);
      if (data != null && mounted) {
        setState(() {
          _advisor = AdvisorProfile.fromJson(data['advisor']);
          _reviews = (data['reviews'] as List)
              .map((e) => AdvisorReview.fromJson(e))
              .toList();
          _loading = false;
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(
          body: Center(child: CircularProgressIndicator(color: kPrimary)));
    }
    if (_advisor == null) {
      return Scaffold(
          appBar: AppBar(),
          body: const Center(child: Text('Advisor not found')));
    }
    final a = _advisor!;

    return Scaffold(
      appBar: AppBar(title: Text(a.fullName ?? 'Advisor')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          // Profile header
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                CircleAvatar(
                  radius: 40,
                  backgroundColor: kPrimary.withOpacity(0.12),
                  child: Text(
                    (a.fullName ?? 'A').substring(0, 1).toUpperCase(),
                    style: const TextStyle(
                        color: kPrimary, fontSize: 32, fontWeight: FontWeight.bold),
                  ),
                ),
                const SizedBox(height: 10),
                Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Text(a.fullName ?? 'Advisor',
                      style: const TextStyle(
                          fontSize: 20, fontWeight: FontWeight.bold)),
                  if (a.isVerified) ...[
                    const SizedBox(width: 6),
                    const Icon(Icons.verified, color: kPrimary, size: 20),
                  ],
                ]),
                if (a.specialization != null)
                  Text(a.specialization!,
                      style: const TextStyle(color: kTextMid, fontSize: 14)),
                const SizedBox(height: 8),
                Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  const Icon(Icons.star, color: kAccent, size: 18),
                  Text('${a.rating.toStringAsFixed(1)} (${a.reviewCount} reviews)',
                      style: const TextStyle(fontWeight: FontWeight.w500)),
                ]),
              ]),
            ),
          ),
          const SizedBox(height: 12),
          // Info card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(children: [
                if (a.location != null)
                  InfoRow(icon: Icons.location_on, label: 'Location', value: a.location!),
                if (a.experienceYears > 0)
                  InfoRow(icon: Icons.work, label: 'Experience',
                      value: '${a.experienceYears} years'),
                if (a.onlineFee > 0)
                  InfoRow(icon: Icons.videocam, label: 'Online Fee',
                      value: '\$${a.onlineFee.toStringAsFixed(2)}'),
                if (a.inPersonFee > 0)
                  InfoRow(icon: Icons.directions_car, label: 'Visit Fee',
                      value: '\$${a.inPersonFee.toStringAsFixed(2)}'),
                if (a.bio != null) ...[
                  const Divider(),
                  Text(a.bio!, style: const TextStyle(color: kTextDark)),
                ],
              ]),
            ),
          ),
          const SizedBox(height: 16),
          // Book button
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              icon: const Icon(Icons.calendar_today),
              label: const Text('Book a Consultation'),
              onPressed: () =>
                  Navigator.pushNamed(context, '/book_advisor', arguments: a),
            ),
          ),
          const SizedBox(height: 20),
          // Reviews
          if (_reviews.isNotEmpty) ...[
            const SectionHeader(title: 'Reviews'),
            const SizedBox(height: 10),
            ..._reviews.map((r) => Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: kPrimary.withOpacity(0.1),
                      child: Text(
                        (r.farmerName ?? 'F').substring(0, 1).toUpperCase(),
                        style: const TextStyle(color: kPrimary),
                      ),
                    ),
                    title: Row(children: [
                      Text(r.farmerName ?? 'Farmer',
                          style: const TextStyle(fontWeight: FontWeight.bold)),
                      const Spacer(),
                      ...List.generate(
                          5,
                          (i) => Icon(Icons.star,
                              size: 13,
                              color: i < r.rating ? kAccent : Colors.grey[300])),
                    ]),
                    subtitle: r.reviewText != null ? Text(r.reviewText!) : null,
                  ),
                )),
          ],
        ]),
      ),
    );
  }
}
