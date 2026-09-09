import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/api_client.dart';
import '../models/user_model.dart';

enum AuthStatus { unknown, authenticated, unauthenticated }

class AuthProvider extends ChangeNotifier {
  AuthStatus _status = AuthStatus.unknown;
  UserModel? _user;
  FarmerProfile? _farmerProfile;
  AdvisorProfile? _advisorProfile;
  String? _error;

  AuthStatus get status => _status;
  UserModel? get user => _user;
  FarmerProfile? get farmerProfile => _farmerProfile;
  AdvisorProfile? get advisorProfile => _advisorProfile;
  String? get error => _error;
  bool get isAuthenticated => _status == AuthStatus.authenticated;
  String get userName => _user?.fullName ?? 'User';
  String get userRole => _user?.role ?? 'farmer';

  AuthProvider() {
    _tryAutoLogin();
  }

  Future<void> _tryAutoLogin() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('token');
    if (token == null) {
      _status = AuthStatus.unauthenticated;
      notifyListeners();
      return;
    }
    try {
      await _fetchMe();
      _status = AuthStatus.authenticated;
    } catch (_) {
      await prefs.remove('token');
      _status = AuthStatus.unauthenticated;
    }
    notifyListeners();
  }

  Future<void> _fetchMe() async {
    final data = await ApiClient.get('/auth/me');
    _user = UserModel.fromJson(data['user']);
    if (data['profile'] != null) {
      if (_user!.role == 'farmer') {
        _farmerProfile = FarmerProfile.fromJson(data['profile']);
      } else if (_user!.role == 'advisor') {
        _advisorProfile = AdvisorProfile.fromJson(data['profile']);
      }
    }
  }

  Future<bool> register({
    required String fullName,
    required String email,
    required String phoneNumber,
    required String password,
    String role = 'farmer',
  }) async {
    _error = null;
    try {
      final data = await ApiClient.post('/auth/register', {
        'full_name': fullName,
        'email': email,
        'phone_number': phoneNumber,
        'password': password,
        'role': role,
      }, auth: false);
      await _saveToken(data['token']);
      _user = UserModel.fromJson(data['user']);
      _status = AuthStatus.authenticated;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> login({required String email, required String password}) async {
    _error = null;
    try {
      final data = await ApiClient.post('/auth/login', {
        'email': email,
        'password': password,
      }, auth: false);
      await _saveToken(data['token']);
      _user = UserModel.fromJson(data['user']);
      await _fetchMe();
      _status = AuthStatus.authenticated;
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('token');
    _user = null;
    _farmerProfile = null;
    _advisorProfile = null;
    _status = AuthStatus.unauthenticated;
    notifyListeners();
  }

  Future<bool> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    _error = null;
    try {
      await ApiClient.post('/auth/change-password', {
        'current_password': currentPassword,
        'new_password': newPassword,
      });
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<void> refreshProfile() async {
    try {
      await _fetchMe();
      notifyListeners();
    } catch (_) {}
  }

  static Future<void> _saveToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('token', token);
  }
}
