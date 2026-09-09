import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../core/theme.dart';
import '../models/advisor_model.dart';
import '../providers/advisor_provider.dart';
import '../providers/auth_provider.dart';
import '../shared/widgets.dart';

class BookingsScreen extends StatefulWidget {
  const BookingsScreen({super.key});
  @override
  State<BookingsScreen> createState() => _BookingsScreenState();
}

class _BookingsScreenState extends State<BookingsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback(
        (_) => context.read<AdvisorProvider>().loadBookings());
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<AdvisorProvider>();
    final role = context.watch<AuthProvider>().userRole;

    return Scaffold(
      appBar: AppBar(title: const Text('My Bookings')),
      body: LoadingOverlay(
        loading: prov.loading,
        child: prov.bookings.isEmpty && !prov.loading
            ? EmptyState(
                icon: Icons.calendar_today_outlined,
                title: 'No bookings yet',
                subtitle: role == 'farmer'
                    ? 'Book a consultation with an advisor'
                    : 'Your incoming bookings will appear here',
                action: role == 'farmer'
                    ? ElevatedButton(
                        onPressed: () => Navigator.pushNamed(context, '/advisors'),
                        child: const Text('Find an Advisor'))
                    : null,
              )
            : ListView.builder(
                padding: const EdgeInsets.all(12),
                itemCount: prov.bookings.length,
                itemBuilder: (ctx, i) =>
                    _BookingCard(booking: prov.bookings[i], role: role),
              ),
      ),
    );
  }
}

class _BookingCard extends StatelessWidget {
  final AdvisorBooking booking;
  final String role;
  const _BookingCard({required this.booking, required this.role});

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              Expanded(
                child: Text(
                  booking.bookingType.replaceAll('_', ' ').toUpperCase(),
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                ),
              ),
              StatusChip(label: booking.status, color: booking.statusColor),
            ]),
            const SizedBox(height: 6),
            if (role == 'farmer' && booking.advisorName != null)
              Text('Advisor: ${booking.advisorName}',
                  style: const TextStyle(color: kTextMid, fontSize: 13)),
            if (role == 'advisor' && booking.farmerName != null)
              Text('Farmer: ${booking.farmerName}',
                  style: const TextStyle(color: kTextMid, fontSize: 13)),
            if (booking.issueDescription != null)
              Text(booking.issueDescription!,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 13)),
            const SizedBox(height: 6),
            Row(children: [
              const Icon(Icons.calendar_today, size: 13, color: kTextMid),
              const SizedBox(width: 4),
              Text(
                booking.preferredDate ?? 'Date TBD',
                style: const TextStyle(fontSize: 12, color: kTextMid),
              ),
              if (booking.preferredTime != null) ...[
                const SizedBox(width: 8),
                const Icon(Icons.access_time, size: 13, color: kTextMid),
                const SizedBox(width: 2),
                Text(booking.preferredTime!,
                    style: const TextStyle(fontSize: 12, color: kTextMid)),
              ],
            ]),
            // Farmer: leave review when completed
            if (role == 'farmer' && booking.status == 'completed') ...[
              const SizedBox(height: 8),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  icon: const Icon(Icons.star_outline, size: 16),
                  label: const Text('Leave a Review'),
                  onPressed: () =>
                      _showReviewSheet(context, booking.id),
                ),
              ),
            ],
          ]),
        ),
      );
}

void _showReviewSheet(BuildContext context, int bookingId) {
  int _rating = 5;
  final _ctrl = TextEditingController();
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx2, ss) => Padding(
        padding: EdgeInsets.only(
            bottom: MediaQuery.of(ctx2).viewInsets.bottom,
            left: 20, right: 20, top: 20),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Text('Rate this consultation',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(5, (i) => IconButton(
              icon: Icon(
                i < _rating ? Icons.star : Icons.star_border,
                color: kAccent, size: 36,
              ),
              onPressed: () => ss(() => _rating = i + 1),
            )),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _ctrl,
            decoration: const InputDecoration(
                labelText: 'Comments (optional)', border: OutlineInputBorder()),
            maxLines: 3,
          ),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () async {
                final ok = await ctx2.read<AdvisorProvider>().submitReview(
                    bookingId, _rating, _ctrl.text.trim());
                if (ctx2.mounted) {
                  Navigator.pop(ctx2);
                  if (ok) {
                    ScaffoldMessenger.of(ctx2).showSnackBar(
                        const SnackBar(content: Text('Review submitted!')));
                  }
                }
              },
              child: const Text('Submit Review'),
            ),
          ),
          const SizedBox(height: 12),
        ]),
      ),
    ),
  );
}
