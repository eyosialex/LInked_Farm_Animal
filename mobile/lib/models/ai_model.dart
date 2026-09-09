import 'package:flutter/material.dart';

class AiConversation {
  final int id;
  final int farmerId;
  final String? title;
  final int? animalId;
  final String? animalSpecies;
  final String? animalName;
  final DateTime? updatedAt;

  const AiConversation({
    required this.id,
    required this.farmerId,
    this.title,
    this.animalId,
    this.animalSpecies,
    this.animalName,
    this.updatedAt,
  });

  factory AiConversation.fromJson(Map<String, dynamic> j) => AiConversation(
        id: j['id'],
        farmerId: j['farmer_id'],
        title: j['title'],
        animalId: j['animal_id'],
        animalSpecies: j['animal_species'],
        animalName: j['animal_name'],
        updatedAt: j['updated_at'] != null ? DateTime.tryParse(j['updated_at']) : null,
      );
}

class AiMessage {
  final int id;
  final int conversationId;
  final String role;
  final String content;
  final String? riskLevel;
  final List<String> sources;
  final bool recommendAdvisor;
  final DateTime createdAt;

  const AiMessage({
    required this.id,
    required this.conversationId,
    required this.role,
    required this.content,
    this.riskLevel,
    this.sources = const [],
    this.recommendAdvisor = false,
    required this.createdAt,
  });

  factory AiMessage.fromJson(Map<String, dynamic> j) {
    List<String> parseSources(dynamic raw) {
      if (raw == null) return [];
      if (raw is List) return raw.map((e) => e.toString()).toList();
      return [];
    }

    return AiMessage(
      id: j['id'],
      conversationId: j['conversation_id'],
      role: j['role'] ?? 'user',
      content: j['content'] ?? '',
      riskLevel: j['risk_level'],
      sources: parseSources(j['sources']),
      recommendAdvisor: j['recommend_advisor'] == true || j['recommend_advisor'] == 1,
      createdAt: j['created_at'] != null
          ? DateTime.tryParse(j['created_at']) ?? DateTime.now()
          : DateTime.now(),
    );
  }

  bool get isUser => role == 'user';

  Color get riskColor {
    if (riskLevel == 'high')   return const Color(0xFFD32F2F);
    if (riskLevel == 'medium') return const Color(0xFFF57C00);
    return const Color(0xFF2E7D32);
  }
}

class ChatMessage {
  final String role;
  final String content;
  final String? riskLevel;
  final List<String> sources;
  final bool recommendAdvisor;
  final bool isLoading;

  const ChatMessage({
    required this.role,
    required this.content,
    this.riskLevel,
    this.sources = const [],
    this.recommendAdvisor = false,
    this.isLoading = false,
  });

  bool get isUser => role == 'user';
}
