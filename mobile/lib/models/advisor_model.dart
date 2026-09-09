import 'package:flutter/material.dart';
import 'user_model.dart';

class AdvisorBooking {
  final int id;
  final int farmerId;
  final int advisorId;
  final String bookingType;
  final String status;
  final int? animalId;
  final String? issueDescription;
  final String? farmLocation;
  final String? preferredDate;
  final String? preferredTime;
  final double? fee;
  final String? notes;
  final String? advisorName;
  final String? farmerName;
  final DateTime? createdAt;

  const AdvisorBooking({
    required this.id,
    required this.farmerId,
    required this.advisorId,
    required this.bookingType,
    required this.status,
    this.animalId,
    this.issueDescription,
    this.farmLocation,
    this.preferredDate,
    this.preferredTime,
    this.fee,
    this.notes,
    this.advisorName,
    this.farmerName,
    this.createdAt,
  });

  factory AdvisorBooking.fromJson(Map<String, dynamic> j) => AdvisorBooking(
        id: j['id'],
        farmerId: j['farmer_id'],
        advisorId: j['advisor_id'],
        bookingType: j['booking_type'] ?? '',
        status: j['status'] ?? 'pending',
        animalId: j['animal_id'],
        issueDescription: j['issue_description'],
        farmLocation: j['farm_location'],
        preferredDate: j['preferred_date'],
        preferredTime: j['preferred_time'],
        fee: double.tryParse(j['fee']?.toString() ?? ''),
        notes: j['notes'],
        advisorName: j['advisor_name'],
        farmerName: j['farmer_name'],
        createdAt: j['created_at'] != null ? DateTime.tryParse(j['created_at']) : null,
      );

  Color get statusColor {
    if (status == 'confirmed')  return const Color(0xFF1565C0);
    if (status == 'in_progress') return const Color(0xFFF57C00);
    if (status == 'completed')  return const Color(0xFF2E7D32);
    if (status == 'cancelled')  return const Color(0xFFD32F2F);
    return const Color(0xFF757575);
  }
}

class AdvisorReview {
  final int id;
  final int bookingId;
  final int farmerId;
  final int advisorId;
  final int rating;
  final String? reviewText;
  final String? farmerName;
  final DateTime? createdAt;

  const AdvisorReview({
    required this.id,
    required this.bookingId,
    required this.farmerId,
    required this.advisorId,
    required this.rating,
    this.reviewText,
    this.farmerName,
    this.createdAt,
  });

  factory AdvisorReview.fromJson(Map<String, dynamic> j) => AdvisorReview(
        id: j['id'],
        bookingId: j['booking_id'],
        farmerId: j['farmer_id'],
        advisorId: j['advisor_id'],
        rating: j['rating'] ?? 0,
        reviewText: j['review_text'],
        farmerName: j['farmer_name'],
        createdAt: j['created_at'] != null ? DateTime.tryParse(j['created_at']) : null,
      );
}


