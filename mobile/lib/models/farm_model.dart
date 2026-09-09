class FarmModel {
  final int id;
  final int farmerId;
  final String name;
  final String? farmType;
  final String? location;
  final double? latitude;
  final double? longitude;
  final double? sizeHectares;
  final String? notes;
  final DateTime? createdAt;

  const FarmModel({
    required this.id,
    required this.farmerId,
    required this.name,
    this.farmType,
    this.location,
    this.latitude,
    this.longitude,
    this.sizeHectares,
    this.notes,
    this.createdAt,
  });

  factory FarmModel.fromJson(Map<String, dynamic> j) => FarmModel(
        id: j['id'],
        farmerId: j['farmer_id'],
        name: j['name'] ?? '',
        farmType: j['farm_type'],
        location: j['location'],
        latitude: double.tryParse(j['latitude']?.toString() ?? ''),
        longitude: double.tryParse(j['longitude']?.toString() ?? ''),
        sizeHectares: double.tryParse(j['size_hectares']?.toString() ?? ''),
        notes: j['notes'],
        createdAt: j['created_at'] != null ? DateTime.tryParse(j['created_at']) : null,
      );
}

class AnimalModel {
  final int id;
  final int farmId;
  final int farmerId;
  final String? name;
  final String? tagId;
  final String species;
  final String? breed;
  final String? sex;
  final String? birthDate;
  final double? weightKg;
  final String status;
  final String? notes;
  final String? farmName;

  const AnimalModel({
    required this.id,
    required this.farmId,
    required this.farmerId,
    this.name,
    this.tagId,
    required this.species,
    this.breed,
    this.sex,
    this.birthDate,
    this.weightKg,
    this.status = 'active',
    this.notes,
    this.farmName,
  });

  factory AnimalModel.fromJson(Map<String, dynamic> j) => AnimalModel(
        id: j['id'],
        farmId: j['farm_id'],
        farmerId: j['farmer_id'],
        name: j['name'],
        tagId: j['tag_id'],
        species: j['species'] ?? '',
        breed: j['breed'],
        sex: j['sex'],
        birthDate: j['birth_date'],
        weightKg: double.tryParse(j['weight_kg']?.toString() ?? ''),
        status: j['status'] ?? 'active',
        notes: j['notes'],
        farmName: j['farm_name'],
      );

  String get displayName => name ?? 'Animal #$id';
  String get speciesIcon {
    switch (species.toLowerCase()) {
      case 'cattle': return '🐄';
      case 'sheep': return '🐑';
      case 'goat': return '🐐';
      case 'poultry': return '🐔';
      default: return '🐾';
    }
  }
}

class HealthRecord {
  final int id;
  final int animalId;
  final String recordType;
  final String description;
  final String? diagnosis;
  final String? treatment;
  final String? medication;
  final String? dosage;
  final String? administeredBy;
  final String? recordDate;
  final String? nextDueDate;
  final String? notes;

  const HealthRecord({
    required this.id,
    required this.animalId,
    required this.recordType,
    required this.description,
    this.diagnosis,
    this.treatment,
    this.medication,
    this.dosage,
    this.administeredBy,
    this.recordDate,
    this.nextDueDate,
    this.notes,
  });

  factory HealthRecord.fromJson(Map<String, dynamic> j) => HealthRecord(
        id: j['id'],
        animalId: j['animal_id'],
        recordType: j['record_type'] ?? '',
        description: j['description'] ?? '',
        diagnosis: j['diagnosis'],
        treatment: j['treatment'],
        medication: j['medication'],
        dosage: j['dosage'],
        administeredBy: j['administered_by'],
        recordDate: j['record_date'],
        nextDueDate: j['next_due_date'],
        notes: j['notes'],
      );
}

class FeedRecord {
  final int id;
  final int animalId;
  final String feedType;
  final double? quantityKg;
  final String? frequency;
  final String? feedDate;
  final String? notes;

  const FeedRecord({
    required this.id,
    required this.animalId,
    required this.feedType,
    this.quantityKg,
    this.frequency,
    this.feedDate,
    this.notes,
  });

  factory FeedRecord.fromJson(Map<String, dynamic> j) => FeedRecord(
        id: j['id'],
        animalId: j['animal_id'],
        feedType: j['feed_type'] ?? '',
        quantityKg: double.tryParse(j['quantity_kg']?.toString() ?? ''),
        frequency: j['frequency'],
        feedDate: j['feed_date'],
        notes: j['notes'],
      );
}
