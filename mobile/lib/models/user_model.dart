class UserModel {
  final int id;
  final String fullName;
  final String email;
  final String phoneNumber;
  final String role;
  final bool? isActive;

  const UserModel({
    required this.id,
    required this.fullName,
    required this.email,
    required this.phoneNumber,
    required this.role,
    this.isActive,
  });

  factory UserModel.fromJson(Map<String, dynamic> j) => UserModel(
        id: j['id'],
        fullName: j['full_name'] ?? '',
        email: j['email'] ?? '',
        phoneNumber: j['phone_number'] ?? '',
        role: j['role'] ?? 'farmer',
        isActive: j['is_active'],
      );
}

class FarmerProfile {
  final int id;
  final int userId;
  final String? location;
  final String preferredLanguage;
  final String? bio;

  const FarmerProfile({
    required this.id,
    required this.userId,
    this.location,
    this.preferredLanguage = 'en',
    this.bio,
  });

  factory FarmerProfile.fromJson(Map<String, dynamic> j) => FarmerProfile(
        id: j['id'],
        userId: j['user_id'],
        location: j['location'],
        preferredLanguage: j['preferred_language'] ?? 'en',
        bio: j['bio'],
      );
}

class AdvisorProfile {
  final int id;
  final int userId;
  final String? specialization;
  final int experienceYears;
  final String? location;
  final String? serviceArea;
  final List<String> languages;
  final double inPersonFee;
  final double onlineFee;
  final double rating;
  final int reviewCount;
  final bool isVerified;
  final String? bio;
  final String? fullName;
  final String? email;
  final String? phoneNumber;

  const AdvisorProfile({
    required this.id,
    required this.userId,
    this.specialization,
    this.experienceYears = 0,
    this.location,
    this.serviceArea,
    this.languages = const [],
    this.inPersonFee = 0.0,
    this.onlineFee = 0.0,
    this.rating = 0.0,
    this.reviewCount = 0,
    this.isVerified = false,
    this.bio,
    this.fullName,
    this.email,
    this.phoneNumber,
  });

  factory AdvisorProfile.fromJson(Map<String, dynamic> j) => AdvisorProfile(
        id: j['id'],
        userId: j['user_id'],
        specialization: j['specialization'],
        experienceYears: j['experience_years'] ?? 0,
        location: j['location'],
        serviceArea: j['service_area'],
        languages: (j['languages'] as List?)?.map((e) => e.toString()).toList() ?? [],
        inPersonFee: double.tryParse(j['in_person_fee']?.toString() ?? '0') ?? 0.0,
        onlineFee: double.tryParse(j['online_fee']?.toString() ?? '0') ?? 0.0,
        rating: double.tryParse(j['rating']?.toString() ?? '0') ?? 0.0,
        reviewCount: j['review_count'] ?? 0,
        isVerified: j['is_verified'] ?? false,
        bio: j['bio'],
        fullName: j['full_name'],
        email: j['email'],
        phoneNumber: j['phone_number'],
      );
}
