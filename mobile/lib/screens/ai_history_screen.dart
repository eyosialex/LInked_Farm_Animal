import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../core/theme.dart';
import '../providers/ai_provider.dart';
import '../shared/widgets.dart';

class AiHistoryScreen extends StatefulWidget {
  const AiHistoryScreen({super.key});
  @override
  State<AiHistoryScreen> createState() => _AiHistoryScreenState();
}

class _AiHistoryScreenState extends State<AiHistoryScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback(
        (_) => context.read<AiProvider>().loadConversations());
  }

  @override
  Widget build(BuildContext context) {
    final ai = context.watch<AiProvider>();
    return Scaffold(
      appBar: AppBar(title: const Text('Chat History')),
      body: ai.conversations.isEmpty
          ? const EmptyState(
              icon: Icons.chat_bubble_outline,
              title: 'No conversations yet',
              subtitle: 'Start chatting with your AI Advisor',
            )
          : ListView.separated(
              padding: const EdgeInsets.all(12),
              separatorBuilder: (_, __) => const Divider(height: 1),
              itemCount: ai.conversations.length,
              itemBuilder: (ctx, i) {
                final conv = ai.conversations[i];
                return ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: kPrimaryLight,
                    child: Icon(Icons.psychology, color: Colors.white, size: 20),
                  ),
                  title: Text(conv.title ?? 'Conversation #${conv.id}',
                      maxLines: 1, overflow: TextOverflow.ellipsis),
                  subtitle: conv.updatedAt != null
                      ? Text(DateFormat('MMM d, yyyy • h:mm a')
                          .format(conv.updatedAt!.toLocal()))
                      : null,
                  trailing: const Icon(Icons.arrow_forward_ios, size: 14),
                  onTap: () async {
                    final msgs = await ai.loadConversationMessages(conv.id);
                    if (!mounted) return;
                    ai.loadFromHistory(msgs, conv.id);
                    Navigator.pop(context);
                  },
                );
              },
            ),
    );
  }
}
