import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, parseJsonList } from '../services/api';
import { AiConversation, AiMessage, Animal } from '../types/api';
import {
  Button,
  Card,
  ChipGroup,
  EmptyState,
  formatDate,
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

const WELCOME_MSG: AiMessage = {
  role: 'assistant',
  content:
    'Hello! Ask me anything about animal care, feeding, breeding, or housing. You can also select one of your animals below for tailored advice.',
  risk_level: 'low',
  sources: [],
  recommend_advisor: false,
};

function formatCareLevel(level?: string | null) {
  const s = (level || '').toLowerCase();
  if (s === 'high') return 'Urgent — Contact Vet';
  if (s === 'medium') return 'Check with Vet';
  return 'Routine Care';
}

const QUICK_PROMPTS = [
  'Balanced dairy cattle feed ration for higher milk yield',
  'Signs of mastitis in dairy cows and immediate steps',
  'Recommended vaccination schedule for newborn calves',
  'Biosecurity checklist for poultry housing',
];

export function AiAdvisorScreen({
  initialQuestion,
  initialAnimalId,
  onClearInitial,
  onGoToAdvisors,
  onRequireAuth,
}: {
  initialQuestion?: string | null;
  initialAnimalId?: number | null;
  onClearInitial?: () => void;
  onGoToAdvisors: () => void;
  onRequireAuth: () => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [conversations, setConversations] = useState<AiConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<AiMessage[]>([WELCOME_MSG]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [selectedAnimalId, setSelectedAnimalId] = useState<number | null>(initialAnimalId ?? null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const loadSidebar = useCallback(async () => {
    if (!user) return;
    try {
      if (user.role === 'farmer') {
        const [convRes, animRes] = await Promise.all([
          api.ai.conversations().catch(() => ({ conversations: [] })),
          api.animals.list().catch(() => ({ animals: [] })),
        ]);
        setConversations(convRes.conversations);
        setAnimals(animRes.animals);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    loadSidebar();
  }, [loadSidebar]);

  useEffect(() => {
    if (initialAnimalId !== undefined && initialAnimalId !== null) {
      setSelectedAnimalId(initialAnimalId);
    }
  }, [initialAnimalId]);

  const sendMessage = useCallback(
    async (textOverride?: string) => {
      const q = (textOverride ?? input).trim();
      if (!q || sending) return;
      if (!user) {
        onRequireAuth();
        return;
      }

      if (!textOverride) setInput('');
      setMessages((prev) => [...prev, { role: 'user', content: q }]);
      setSending(true);

      try {
        const res = await api.ai.ask({
          question: q,
          animal_id: selectedAnimalId,
          conversation_id: activeConvId,
        });
        if (res.conversation_id && !activeConvId) {
          setActiveConvId(res.conversation_id);
          loadSidebar();
        }
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: res.answer,
            risk_level: res.riskLevel,
            sources: res.sources || [],
            recommend_advisor: res.recommendAdvisor,
          },
        ]);
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'AI request failed';
        showToast(msg, 'error');
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `Could not reach AI service: ${msg}`,
            risk_level: 'medium',
            recommend_advisor: true,
          },
        ]);
      } finally {
        setSending(false);
        setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
      }
    },
    [input, sending, user, selectedAnimalId, activeConvId, loadSidebar, onRequireAuth, showToast]
  );

  useEffect(() => {
    if (initialQuestion && user) {
      const q = initialQuestion;
      onClearInitial?.();
      sendMessage(q);
    }
  }, [initialQuestion, user, onClearInitial, sendMessage]);

  const openConversation = async (conv: AiConversation) => {
    setActiveConvId(conv.id);
    setSelectedAnimalId(conv.animal_id ?? null);
    try {
      const res = await api.ai.messages(conv.id);
      setMessages(
        res.messages.length > 0
          ? res.messages.map((m) => ({
              ...m,
              sources: parseJsonList(m.sources),
            }))
          : [WELCOME_MSG]
      );
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 80);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to load conversation', 'error');
    }
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([WELCOME_MSG]);
  };

  if (!user) {
    return (
      <EmptyState
        icon="sparkles-outline"
        title="Sign in to use AI Farm Advisor"
        subtitle="Your conversations and animal health context are securely saved to your account."
        action={<Button label="Sign In / Register" onPress={onRequireAuth} />}
      />
    );
  }

  return (
    <View style={[styles.layout, isWide && styles.layoutWide]}>
      {/* Conversation History Sidebar */}
      <Card style={[styles.historyPane, isWide && styles.historyPaneWide]}>
        <Button
          label="New Conversation"
          icon="add-circle-outline"
          onPress={startNewChat}
        />
        <Text style={styles.historyTitle}>Recent Chats</Text>
        <ScrollView style={{ maxHeight: isWide ? 480 : 150 }} showsVerticalScrollIndicator={false}>
          {conversations.length === 0 ? (
            <Text style={styles.historyEmpty}>No saved conversations yet.</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {conversations.map((c) => {
                const active = activeConvId === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => openConversation(c)}
                    style={[styles.convItem, active && styles.convItemActive]}
                  >
                    <Text style={[styles.convTitle, active && styles.convTitleActive]} numberOfLines={1}>
                      {c.title || `Consultation #${c.id}`}
                    </Text>
                    <Text style={styles.convMeta}>
                      {c.animal_name || c.animal_species ? `${c.animal_name || c.animal_species} • ` : ''}
                      {formatDate(c.updated_at || c.created_at)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
      </Card>

      {/* Main Chat Pane */}
      <Card style={styles.chatPane}>
        <View style={styles.chatHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.chatTitle}>AI Farm Assistant</Text>
            <Text style={styles.chatSub}>
              Helpful farm advice • Always contact a vet for emergencies
            </Text>
          </View>
          <Button
            label="Find Vet"
            size="sm"
            variant="outline"
            icon="medkit-outline"
            onPress={onGoToAdvisors}
          />
        </View>

        {animals.length > 0 ? (
          <View style={styles.animalContextBar}>
            <Text style={styles.contextLabel}>Animal:</Text>
            <ChipGroup
              options={[
                { label: 'General Farm', value: 'none' },
                ...animals.map((a) => ({
                  label: `${a.name || a.tag_id || a.species} (${a.species})`,
                  value: String(a.id),
                })),
              ]}
              value={selectedAnimalId ? String(selectedAnimalId) : 'none'}
              onChange={(v) => setSelectedAnimalId(v === 'none' ? null : Number(v))}
            />
          </View>
        ) : null}

        <ScrollView
          ref={scrollRef}
          style={styles.messagesScroll}
          contentContainerStyle={styles.messagesList}
        >
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            const sources = parseJsonList(m.sources);
            return (
              <View
                key={idx}
                style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowAi]}
              >
                <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAi]}>
                  <Text style={[styles.msgText, isUser && styles.msgTextUser]}>{m.content}</Text>
                </View>

                {!isUser ? (
                  <View style={styles.aiMetaRow}>
                    {m.risk_level ? (
                      <StatusPill label={formatCareLevel(m.risk_level)} status={m.risk_level} />
                    ) : null}
                    {sources.map((src, sIdx) => (
                      <View key={sIdx} style={styles.sourceChip}>
                        <Text style={styles.sourceChipText}>{src}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {!isUser && m.recommend_advisor ? (
                  <Pressable onPress={onGoToAdvisors} style={styles.advisorCta}>
                    <Ionicons name="medkit" size={16} color={colors.warning} />
                    <Text style={styles.advisorCtaText}>
                      We recommend booking a vet or advisor for a closer look
                    </Text>
                    <Ionicons name="arrow-forward" size={15} color={colors.warning} />
                  </Pressable>
                ) : null}
              </View>
            );
          })}

          {sending ? (
            <View style={[styles.msgRow, styles.msgRowAi]}>
              <View style={[styles.bubble, styles.bubbleAi, { flexDirection: 'row', gap: 10, alignItems: 'center' }]}>
                <ActivityIndicator size="small" color={colors.primaryMid} />
                <Text style={styles.msgText}>Thinking...</Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {messages.length <= 1 ? (
          <View style={styles.quickPromptsWrap}>
            {QUICK_PROMPTS.map((q) => (
              <Pressable key={q} onPress={() => sendMessage(q)} style={styles.quickChip}>
                <Ionicons name="sparkles-outline" size={13} color={colors.primaryMid} />
                <Text style={styles.quickChipText}>{q}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            placeholder="Describe animal symptoms, feed question, or farm issue..."
            placeholderTextColor={colors.textMuted}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => sendMessage()}
          />
          <Button
            label="Send"
            icon="send"
            disabled={sending || !input.trim()}
            onPress={() => sendMessage()}
          />
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  layout: {
    flex: 1,
    gap: 16,
  },
  layoutWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 620,
  },
  historyPane: {
    gap: 12,
  },
  historyPaneWide: {
    width: 280,
  },
  historyTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  historyEmpty: {
    fontSize: 13,
    color: colors.textMuted,
    paddingVertical: 12,
  },
  convItem: {
    padding: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    gap: 2,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  convItemActive: {
    borderColor: colors.primaryMid,
    backgroundColor: colors.primarySoft,
  },
  convTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  convTitleActive: {
    color: colors.primary,
  },
  convMeta: {
    fontSize: 11,
    color: colors.textMuted,
  },
  chatPane: {
    flex: 1,
    padding: 0,
    overflow: 'hidden',
    minHeight: 540,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  chatTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  chatSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  animalContextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: colors.surfaceMuted,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  contextLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  messagesScroll: {
    flex: 1,
    maxHeight: 420,
  },
  messagesList: {
    padding: 16,
    gap: 14,
  },
  msgRow: {
    maxWidth: '84%',
    gap: 6,
  },
  msgRowUser: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  msgRowAi: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: radii.lg,
  },
  bubbleUser: {
    backgroundColor: colors.primaryMid,
    borderBottomRightRadius: 4,
  },
  bubbleAi: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.text,
  },
  msgTextUser: {
    color: '#FFFFFF',
  },
  aiMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  sourceChip: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  sourceChipText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  advisorCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: '#FCD34D',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  advisorCtaText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.warning,
  },
  quickPromptsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  quickChipText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
});
