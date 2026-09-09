import 'package:flutter/material.dart';
import '../core/api_client.dart';
import '../models/ai_model.dart';

class AiProvider extends ChangeNotifier {
  final List<ChatMessage> _messages = [];
  int? _conversationId;
  bool _loading = false;
  String? _error;
  List<AiConversation> _conversations = [];

  List<ChatMessage> get messages => List.unmodifiable(_messages);
  int? get conversationId => _conversationId;
  bool get loading => _loading;
  String? get error => _error;
  List<AiConversation> get conversations => _conversations;

  void startNewChat() {
    _messages.clear();
    _conversationId = null;
    _error = null;
    _messages.add(const ChatMessage(
      role: 'assistant',
      content:
          'Hello! I am your AI Farm Advisor. Ask me anything about your animals or farm.',
    ));
    notifyListeners();
  }

  Future<void> sendMessage(String question, {int? animalId}) async {
    if (question.trim().isEmpty) return;
    _error = null;

    _messages.add(ChatMessage(role: 'user', content: question));
    _messages.add(const ChatMessage(role: 'assistant', content: '', isLoading: true));
    notifyListeners();

    try {
      final body = <String, dynamic>{'question': question};
      if (animalId != null) body['animal_id'] = animalId;
      if (_conversationId != null) body['conversation_id'] = _conversationId;

      final data = await ApiClient.post('/ai/ask', body);

      _conversationId = data['conversation_id'];
      _messages.removeLast(); // remove loading bubble
      _messages.add(ChatMessage(
        role: 'assistant',
        content: data['answer'] ?? '',
        riskLevel: data['riskLevel'],
        sources: (data['sources'] as List?)?.map((e) => e.toString()).toList() ?? [],
        recommendAdvisor: data['recommendAdvisor'] ?? false,
      ));
    } catch (e) {
      _messages.removeLast();
      _messages.add(ChatMessage(
        role: 'assistant',
        content: 'Sorry, I could not process your request. Please try again.',
        riskLevel: 'medium',
        recommendAdvisor: true,
      ));
      _error = e.toString();
    }
    notifyListeners();
  }

  Future<void> loadConversations() async {
    try {
      final data = await ApiClient.get('/ai/conversations');
      _conversations = (data['conversations'] as List)
          .map((e) => AiConversation.fromJson(e))
          .toList();
      notifyListeners();
    } catch (_) {}
  }

  Future<List<AiMessage>> loadConversationMessages(int conversationId) async {
    try {
      final data = await ApiClient.get('/ai/conversations/$conversationId');
      return (data['messages'] as List).map((e) => AiMessage.fromJson(e)).toList();
    } catch (_) {
      return [];
    }
  }

  void loadFromHistory(List<AiMessage> msgs, int convId) {
    _messages.clear();
    _conversationId = convId;
    for (final m in msgs) {
      _messages.add(ChatMessage(
        role: m.role,
        content: m.content,
        riskLevel: m.riskLevel,
        sources: m.sources,
        recommendAdvisor: m.recommendAdvisor,
      ));
    }
    notifyListeners();
  }
}
