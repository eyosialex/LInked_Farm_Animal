import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../models/farm_model.dart';

class FarmProvider extends ChangeNotifier {
  List<FarmModel> _farms = [];
  List<AnimalModel> _animals = [];
  bool _loading = false;
  String? _error;

  List<FarmModel> get farms => _farms;
  List<AnimalModel> get animals => _animals;
  bool get loading => _loading;
  String? get error => _error;

  void _setLoading(bool v) { _loading = v; notifyListeners(); }

  // ─── FARMS ────────────────────────────────────────────────

  Future<void> loadFarms() async {
    _setLoading(true);
    _error = null;
    try {
      final data = await ApiClient.get('/farms');
      _farms = (data['farms'] as List).map((e) => FarmModel.fromJson(e)).toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _setLoading(false);
    }
  }

  Future<FarmModel?> createFarm(Map<String, dynamic> body) async {
    try {
      final data = await ApiClient.post('/farms', body);
      final farm = FarmModel.fromJson(data['farm']);
      _farms.insert(0, farm);
      notifyListeners();
      return farm;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }

  Future<bool> updateFarm(int id, Map<String, dynamic> body) async {
    try {
      final data = await ApiClient.patch('/farms/$id', body);
      final updated = FarmModel.fromJson(data['farm']);
      final idx = _farms.indexWhere((f) => f.id == id);
      if (idx >= 0) { _farms[idx] = updated; notifyListeners(); }
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> deleteFarm(int id) async {
    try {
      await ApiClient.delete('/farms/$id');
      _farms.removeWhere((f) => f.id == id);
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  // ─── ANIMALS ──────────────────────────────────────────────

  Future<void> loadAnimals({String? farmId, String? species, String? status}) async {
    _setLoading(true);
    _error = null;
    try {
      final query = <String, String>{};
      if (farmId != null) query['farm_id'] = farmId;
      if (species != null) query['species'] = species;
      if (status != null) query['status'] = status;
      final data = await ApiClient.get('/animals', query: query);
      _animals = (data['animals'] as List).map((e) => AnimalModel.fromJson(e)).toList();
    } catch (e) {
      _error = e.toString();
    } finally {
      _setLoading(false);
    }
  }

  Future<AnimalModel?> createAnimal(Map<String, dynamic> body) async {
    try {
      final data = await ApiClient.post('/animals', body);
      final animal = AnimalModel.fromJson(data['animal']);
      _animals.insert(0, animal);
      notifyListeners();
      return animal;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }

  Future<bool> updateAnimal(int id, Map<String, dynamic> body) async {
    try {
      final data = await ApiClient.patch('/animals/$id', body);
      final updated = AnimalModel.fromJson(data['animal']);
      final idx = _animals.indexWhere((a) => a.id == id);
      if (idx >= 0) { _animals[idx] = updated; notifyListeners(); }
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  Future<bool> deleteAnimal(int id) async {
    try {
      await ApiClient.delete('/animals/$id');
      _animals.removeWhere((a) => a.id == id);
      notifyListeners();
      return true;
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return false;
    }
  }

  // ─── HEALTH RECORDS ───────────────────────────────────────

  Future<List<HealthRecord>> loadHealthRecords(int animalId) async {
    try {
      final data = await ApiClient.get('/animals/$animalId/health');
      return (data['records'] as List).map((e) => HealthRecord.fromJson(e)).toList();
    } catch (_) { return []; }
  }

  Future<HealthRecord?> createHealthRecord(int animalId, Map<String, dynamic> body) async {
    try {
      final data = await ApiClient.post('/animals/$animalId/health', body);
      return HealthRecord.fromJson(data['record']);
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }

  // ─── FEED RECORDS ─────────────────────────────────────────

  Future<List<FeedRecord>> loadFeedRecords(int animalId) async {
    try {
      final data = await ApiClient.get('/animals/$animalId/feed');
      return (data['records'] as List).map((e) => FeedRecord.fromJson(e)).toList();
    } catch (_) { return []; }
  }

  Future<FeedRecord?> createFeedRecord(int animalId, Map<String, dynamic> body) async {
    try {
      final data = await ApiClient.post('/animals/$animalId/feed', body);
      return FeedRecord.fromJson(data['record']);
    } catch (e) {
      _error = e.toString();
      notifyListeners();
      return null;
    }
  }
}
