import 'package:flutter/material.dart';

class FarmJob {
  final int id;
  final int postedBy;
  final int? farmId;
  final String title;
  final String description;
  final String? location;
  final String jobType;
  final List<String> requiredSkills;
  final String? duration;
  final String? compensation;
  final String? schedule;
  final String status;
  final String? applicationDeadline;
  final String? posterName;
  final String? farmName;
  final DateTime? createdAt;

  const FarmJob({
    required this.id,
    required this.postedBy,
    this.farmId,
    required this.title,
    required this.description,
    this.location,
    this.jobType = 'full_time',
    this.requiredSkills = const [],
    this.duration,
    this.compensation,
    this.schedule,
    this.status = 'open',
    this.applicationDeadline,
    this.posterName,
    this.farmName,
    this.createdAt,
  });

  factory FarmJob.fromJson(Map<String, dynamic> j) => FarmJob(
        id: j['id'],
        postedBy: j['posted_by'],
        farmId: j['farm_id'],
        title: j['title'] ?? '',
        description: j['description'] ?? '',
        location: j['location'],
        jobType: j['job_type'] ?? 'full_time',
        requiredSkills:
            (j['required_skills'] as List?)?.map((e) => e.toString()).toList() ?? [],
        duration: j['duration'],
        compensation: j['compensation'],
        schedule: j['schedule'],
        status: j['status'] ?? 'open',
        applicationDeadline: j['application_deadline'],
        posterName: j['poster_name'],
        farmName: j['farm_name'],
        createdAt: j['created_at'] != null ? DateTime.tryParse(j['created_at']) : null,
      );

  String get jobTypeLabel {
    switch (jobType) {
      case 'full_time': return 'Full Time';
      case 'part_time': return 'Part Time';
      case 'contract': return 'Contract';
      case 'seasonal': return 'Seasonal';
      default: return jobType;
    }
  }

  Color get typeColor {
    switch (jobType) {
      case 'full_time': return const Color(0xFF1565C0);
      case 'part_time': return const Color(0xFF2E7D32);
      case 'contract': return const Color(0xFFF57C00);
      case 'seasonal': return const Color(0xFF6A1B9A);
      default: return const Color(0xFF757575);
    }
  }
}

class JobApplication {
  final int id;
  final int jobId;
  final int applicantId;
  final String? coverMessage;
  final String? experience;
  final List<String> skills;
  final String? availability;
  final String status;
  final String? fullName;
  final String? email;
  final String? phoneNumber;
  final String? jobTitle;
  final String? jobLocation;
  final DateTime? createdAt;

  const JobApplication({
    required this.id,
    required this.jobId,
    required this.applicantId,
    this.coverMessage,
    this.experience,
    this.skills = const [],
    this.availability,
    this.status = 'pending',
    this.fullName,
    this.email,
    this.phoneNumber,
    this.jobTitle,
    this.jobLocation,
    this.createdAt,
  });

  factory JobApplication.fromJson(Map<String, dynamic> j) => JobApplication(
        id: j['id'],
        jobId: j['job_id'],
        applicantId: j['applicant_id'],
        coverMessage: j['cover_message'],
        experience: j['experience'],
        skills: (j['skills'] as List?)?.map((e) => e.toString()).toList() ?? [],
        availability: j['availability'],
        status: j['status'] ?? 'pending',
        fullName: j['full_name'],
        email: j['email'],
        phoneNumber: j['phone_number'],
        jobTitle: j['job_title'],
        jobLocation: j['job_location'],
        createdAt: j['created_at'] != null ? DateTime.tryParse(j['created_at']) : null,
      );

  Color get statusColor {
    switch (status) {
      case 'shortlisted': return const Color(0xFF1565C0);
      case 'hired': return const Color(0xFF2E7D32);
      case 'rejected': return const Color(0xFFD32F2F);
      case 'reviewed': return const Color(0xFFF57C00);
      default: return const Color(0xFF757575);
    }
  }
}
