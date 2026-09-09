import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../models/notification_model.dart';

class NotificationProvider extends ChangeNotifier {
  List<NotificationModel> _notifications = [];
  int _unreadCount = 0;
  bool _loading = false;

  List<NotificationModel> get notifications => _notifications;
  int get unreadCount => _unreadCount;
  bool get loading => _loading;

  Future<void> load({bool unreadOnly = false}) async {
    _loading = true;
    notifyListeners();
    try {
      final q = unreadOnly ? {'unread_only': 'true'} : <String, String>{};
      final data = await ApiClient.get('/notifications', query: q);
      _notifications = (data['notifications'] as List)
          .map((e) => NotificationModel.fromJson(e))
          .toList();
      _unreadCount = data['unread_count'] ?? 0;
    } catch (_) {}
    _loading = false;
    notifyListeners();
  }

  Future<void> markRead(int id) async {
    try {
      await ApiClient.patch('/notifications/$id/read', {});
      final idx = _notifications.indexWhere((n) => n.id == id);
      if (idx >= 0 && !_notifications[idx].isRead) {
        _unreadCount = (_unreadCount - 1).clamp(0, 9999);
      }
      await load();
    } catch (_) {}
  }

  Future<void> markAllRead() async {
    try {
      await ApiClient.patch('/notifications/read-all', {});
      _unreadCount = 0;
      await load();
    } catch (_) {}
  }

  Future<void> delete(int id) async {
    try {
      await ApiClient.delete('/notifications/$id');
      _notifications.removeWhere((n) => n.id == id);
      notifyListeners();
    } catch (_) {}
  }
}
