import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../models/job_model.dart';

class JobProvider extends ChangeNotifier {
  List<FarmJob> _jobs = [];
  List<FarmJob> _myJobs = [];
  List<JobApplication> _myApplications = [];
  bool _loading = false;
  String? _error;

  List<FarmJob> get jobs => _jobs;
  List<FarmJob> get myJobs => _myJobs;
  List<JobApplication> get myApplications => _myApplications;
  bool get loading => _loading;
  String? get error => _error;

  void _setLoading(bool v) { _loading = v; notifyListeners(); }

  Future<void> loadJobs({String? location, String? jobType, String? search}) async {
    _setLoading(true);
    _error = null;
    try {
      final q = <String, String>{};
      if (location != null) q['location'] = location;
      if (jobType != null) q['job_type'] = jobType;
      if (search != null) q['search'] = search;
      final data = await ApiClient.get('/jobs', auth: false, query: q);
      _jobs = (data['jobs'] as List).map((e) => FarmJob.fromJson(e)).toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _setLoading(false);
    }
  }

  Future<void> loadMyJobs() async {
    try {
      final data = await ApiClient.get('/jobs/my/posted');
      _myJobs = (data['jobs'] as List).map((e) => FarmJob.fromJson(e)).toList();
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      notifyListeners();
    }
  }

  Future<void> loadMyApplications() async {
    try {
      final data = await ApiClient.get('/jobs/my/applications');
      _myApplications = (data['applications'] as List)
          .map((e) => JobApplication.fromJson(e))
          .toList();
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      notifyListeners();
    }
  }

  Future<FarmJob?> createJob(Map<String, dynamic> body) async {
    try {
      final data = await ApiClient.post('/jobs', body);
      final job = FarmJob.fromJson(data['job']);
      _myJobs.insert(0, job);
      notifyListeners();
      return job;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }

  Future<bool> applyForJob(int jobId, Map<String, dynamic> body) async {
    try {
      await ApiClient.post('/jobs/$jobId/apply', body);
      await loadMyApplications();
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<List<JobApplication>> getApplicationsForJob(int jobId) async {
    try {
      final data = await ApiClient.get('/jobs/$jobId/applications');
      return (data['applications'] as List)
          .map((e) => JobApplication.fromJson(e))
          .toList();
    } catch (_) { return []; }
  }
}
