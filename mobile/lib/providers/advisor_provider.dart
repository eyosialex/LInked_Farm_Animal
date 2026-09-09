import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../models/user_model.dart';
import '../models/advisor_model.dart';

class AdvisorProvider extends ChangeNotifier {
  List<AdvisorProfile> _advisors = [];
  List<AdvisorBooking> _bookings = [];
  bool _loading = false;
  String? _error;

  List<AdvisorProfile> get advisors => _advisors;
  List<AdvisorBooking> get bookings => _bookings;
  bool get loading => _loading;
  String? get error => _error;

  void _setLoading(bool v) { _loading = v; notifyListeners(); }

  Future<void> loadAdvisors({
    String? specialization,
    String? location,
    bool verifiedOnly = false,
  }) async {
    _setLoading(true);
    _error = null;
    try {
      final q = <String, String>{};
      if (specialization != null) q['specialization'] = specialization;
      if (location != null) q['location'] = location;
      if (verifiedOnly) q['verified'] = 'true';
      final data = await ApiClient.get('/advisors', auth: false, query: q);
      _advisors = (data['advisors'] as List)
          .map((e) => AdvisorProfile.fromJson(e))
          .toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _setLoading(false);
    }
  }

  Future<Map<String, dynamic>?> getAdvisorDetail(int id) async {
    try {
      final data = await ApiClient.get('/advisors/$id', auth: false);
      return data;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }

  Future<void> loadBookings() async {
    _setLoading(true);
    _error = null;
    try {
      final data = await ApiClient.get('/advisors/bookings');
      _bookings = (data['bookings'] as List)
          .map((e) => AdvisorBooking.fromJson(e))
          .toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _setLoading(false);
    }
  }

  Future<AdvisorBooking?> createBooking(Map<String, dynamic> body) async {
    try {
      final data = await ApiClient.post('/advisors/bookings', body);
      final booking = AdvisorBooking.fromJson(data['booking']);
      _bookings.insert(0, booking);
      notifyListeners();
      return booking;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }

  Future<bool> submitReview(int bookingId, int rating, String? text) async {
    try {
      final body = <String, dynamic>{'rating': rating};
      if (text != null && text.isNotEmpty) body['review_text'] = text;
      await ApiClient.post('/advisors/bookings/$bookingId/review', body);
      // Reload bookings to reflect completed state
      await loadBookings();
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  String? get lastError => _error;
}
