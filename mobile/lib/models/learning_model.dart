import 'package:flutter/material.dart';

class LearningMaterial {
  final int id;
  final String title;
  final String? description;
  final String contentType;
  final String category;
  final String? contentUrl;
  final String? contentBody;
  final String? thumbnailUrl;
  final int? durationMinutes;
  final String language;
  final bool isPublished;
  final bool isFree;
  final String? authorName;
  final DateTime? createdAt;

  const LearningMaterial({
    required this.id,
    required this.title,
    this.description,
    required this.contentType,
    required this.category,
    this.contentUrl,
    this.contentBody,
    this.thumbnailUrl,
    this.durationMinutes,
    this.language = 'en',
    this.isPublished = false,
    this.isFree = true,
    this.authorName,
    this.createdAt,
  });

  factory LearningMaterial.fromJson(Map<String, dynamic> j) => LearningMaterial(
        id: j['id'],
        title: j['title'] ?? '',
        description: j['description'],
        contentType: j['content_type'] ?? 'article',
        category: j['category'] ?? 'other',
        contentUrl: j['content_url'],
        contentBody: j['content_body'],
        thumbnailUrl: j['thumbnail_url'],
        durationMinutes: j['duration_minutes'],
        language: j['language'] ?? 'en',
        isPublished: j['is_published'] ?? false,
        isFree: j['is_free'] ?? true,
        authorName: j['author_name'],
        createdAt: j['created_at'] != null ? DateTime.tryParse(j['created_at']) : null,
      );

  IconData get typeIcon {
    switch (contentType) {
      case 'video': return Icons.play_circle_outline;
      case 'pdf': return Icons.picture_as_pdf;
      case 'course': return Icons.school;
      case 'quiz': return Icons.quiz;
      case 'guide': return Icons.menu_book;
      default: return Icons.article;
    }
  }

  Color get categoryColor {
    switch (category) {
      case 'cattle': return const Color(0xFF795548);
      case 'sheep': return const Color(0xFF9E9E9E);
      case 'goats': return const Color(0xFF607D8B);
      case 'poultry': return const Color(0xFFF9A825);
      case 'animal_health': return const Color(0xFFD32F2F);
      case 'nutrition': return const Color(0xFF2E7D32);
      case 'breeding': return const Color(0xFF6A1B9A);
      case 'housing': return const Color(0xFF1565C0);
      case 'hygiene': return const Color(0xFF00838F);
      default: return const Color(0xFF757575);
    }
  }
}

class LearningProgress {
  final int id;
  final int userId;
  final int materialId;
  final String status;
  final int progressPercent;
  final DateTime? completedAt;
  final String? title;
  final String? contentType;
  final String? category;
  final String? thumbnailUrl;

  const LearningProgress({
    required this.id,
    required this.userId,
    required this.materialId,
    required this.status,
    required this.progressPercent,
    this.completedAt,
    this.title,
    this.contentType,
    this.category,
    this.thumbnailUrl,
  });

  factory LearningProgress.fromJson(Map<String, dynamic> j) => LearningProgress(
        id: j['id'],
        userId: j['user_id'],
        materialId: j['material_id'],
        status: j['status'] ?? 'started',
        progressPercent: j['progress_percent'] ?? 0,
        completedAt: j['completed_at'] != null ? DateTime.tryParse(j['completed_at']) : null,
        title: j['title'],
        contentType: j['content_type'],
        category: j['category'],
        thumbnailUrl: j['thumbnail_url'],
      );
}
