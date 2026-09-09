import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../core/theme.dart';
import '../models/notification_model.dart';
import '../providers/notification_provider.dart';
import '../shared/widgets.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});
  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback(
        (_) => context.read<NotificationProvider>().load());
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<NotificationProvider>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (prov.unreadCount > 0)
            TextButton(
              onPressed: () => prov.markAllRead(),
              child: const Text('Mark all read',
                  style: TextStyle(color: Colors.white)),
            ),
        ],
      ),
      body: LoadingOverlay(
        loading: prov.loading,
        child: prov.notifications.isEmpty && !prov.loading
            ? const EmptyState(
                icon: Icons.notifications_none,
                title: 'No notifications',
                subtitle: 'You\'re all caught up!',
              )
            : RefreshIndicator(
                onRefresh: () => prov.load(),
                child: ListView.separated(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  separatorBuilder: (_, __) =>
                      const Divider(height: 1, indent: 72),
                  itemCount: prov.notifications.length,
                  itemBuilder: (ctx, i) =>
                      _NotificationTile(n: prov.notifications[i]),
                ),
              ),
      ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  final NotificationModel n;
  const _NotificationTile({required this.n});

  @override
  Widget build(BuildContext context) {
    return Dismissible(
      key: Key('notif_${n.id}'),
      direction: DismissDirection.endToStart,
      background: Container(
        alignment: Alignment.centerRight,
        color: const Color(0xFFD32F2F),
        padding: const EdgeInsets.only(right: 20),
        child: const Icon(Icons.delete, color: Colors.white),
      ),
      onDismissed: (_) => context.read<NotificationProvider>().delete(n.id),
      child: ListTile(
        tileColor: n.isRead ? null : kPrimary.withOpacity(0.05),
        leading: CircleAvatar(
          backgroundColor: n.typeColor.withOpacity(0.12),
          child: Icon(n.typeIcon, color: n.typeColor, size: 20),
        ),
        title: Text(
          n.title,
          style: TextStyle(
            fontWeight: n.isRead ? FontWeight.normal : FontWeight.bold,
            fontSize: 14,
          ),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(n.body,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 13)),
            const SizedBox(height: 2),
            Text(
              DateFormat('MMM d · h:mm a').format(n.createdAt.toLocal()),
              style: const TextStyle(fontSize: 11, color: kTextMid),
            ),
          ],
        ),
        onTap: () {
          if (!n.isRead) {
            context.read<NotificationProvider>().markRead(n.id);
          }
        },
      ),
    );
  }
}
