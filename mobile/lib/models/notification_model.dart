import 'package:flutter/material.dart';

class NotificationModel {
  final int id;
  final int userId;
  final String type;
  final String title;
  final String body;
  final bool isRead;
  final DateTime createdAt;

  const NotificationModel({
    required this.id,
    required this.userId,
    required this.type,
    required this.title,
    required this.body,
    required this.isRead,
    required this.createdAt,
  });

  factory NotificationModel.fromJson(Map<String, dynamic> j) => NotificationModel(
        id: j['id'],
        userId: j['user_id'],
        type: j['type'] ?? 'system_alert',
        title: j['title'] ?? '',
        body: j['body'] ?? '',
        isRead: j['is_read'] ?? false,
        createdAt: j['created_at'] != null
            ? DateTime.tryParse(j['created_at']) ?? DateTime.now()
            : DateTime.now(),
      );

  IconData get typeIcon {
    switch (type) {
      case 'booking_update': return Icons.calendar_today;
      case 'job_application': return Icons.work;
      case 'marketplace_update': return Icons.shopping_bag;
      case 'advisor_message': return Icons.person;
      case 'learning_reminder': return Icons.school;
      default: return Icons.notifications;
    }
  }

  Color get typeColor {
    switch (type) {
      case 'booking_update': return const Color(0xFF1565C0);
      case 'job_application': return const Color(0xFF6A1B9A);
      case 'marketplace_update': return const Color(0xFF2E7D32);
      case 'advisor_message': return const Color(0xFF00838F);
      case 'learning_reminder': return const Color(0xFFF57C00);
      default: return const Color(0xFF757575);
    }
  }
}
