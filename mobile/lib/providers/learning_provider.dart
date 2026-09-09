import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../models/learning_model.dart';

class LearningProvider extends ChangeNotifier {
  List<LearningMaterial> _materials = [];
  List<LearningProgress> _myProgress = [];
  bool _loading = false;
  String? _error;

  List<LearningMaterial> get materials => _materials;
  List<LearningProgress> get myProgress => _myProgress;
  bool get loading => _loading;
  String? get error => _error;

  void _setLoading(bool v) { _loading = v; notifyListeners(); }

  Future<void> loadMaterials({
    String? category,
    String? contentType,
    String? search,
  }) async {
    _setLoading(true);
    _error = null;
    try {
      final q = <String, String>{};
      if (category != null) q['category'] = category;
      if (contentType != null) q['content_type'] = contentType;
      if (search != null) q['search'] = search;
      final data = await ApiClient.get('/learning', auth: false, query: q);
      _materials =
          (data['materials'] as List).map((e) => LearningMaterial.fromJson(e)).toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _setLoading(false);
    }
  }

  Future<LearningMaterial?> getMaterial(int id) async {
    try {
      final data = await ApiClient.get('/learning/$id', auth: false);
      return LearningMaterial.fromJson(data['material']);
    } catch (_) { return null; }
  }

  Future<void> loadMyProgress() async {
    try {
      final data = await ApiClient.get('/learning/progress/my');
      _myProgress = (data['progress'] as List)
          .map((e) => LearningProgress.fromJson(e))
          .toList();
      notifyListeners();
    } catch (e) {
      _error = e.toString();
      notifyListeners();
    }
  }

  Future<void> updateProgress(int materialId, int percent) async {
    try {
      await ApiClient.post('/learning/$materialId/progress', {
        'progress_percent': percent,
      });
      // Update local progress list
      final idx = _myProgress.indexWhere((p) => p.materialId == materialId);
      await loadMyProgress();
      if (idx < 0) notifyListeners();
    } catch (_) {}
  }
}
