import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { AppNotification } from '../types/api';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  formatDate,
  LoadingState,
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

export function NotificationsScreen({ onRequireAuth }: { onRequireAuth: () => void }) {
  const { user, setUnreadNotifications } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.notifications.list();
      setItems(res.notifications);
      setUnreadNotifications(res.unread_count);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [user, setUnreadNotifications]);

  useEffect(() => {
    load();
  }, [load]);

  if (!user) {
    return (
      <EmptyState
        icon="notifications-outline"
        title="Sign in to view notifications"
        action={<Button label="Sign In" onPress={onRequireAuth} />}
      />
    );
  }

  const markRead = async (id: number) => {
    try {
      await api.notifications.markRead(id);
      load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to mark read', 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      showToast('All notifications marked read', 'success');
      load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to mark all read', 'error');
    }
  };

  const remove = async (id: number) => {
    try {
      await api.notifications.remove(id);
      load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to delete', 'error');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.toolbar}>
        <Text style={styles.heading}>Notifications ({items.length})</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Refresh" variant="outline" size="sm" icon="refresh" onPress={load} />
          {items.some((n) => !n.is_read) ? (
            <Button label="Mark All Read" size="sm" icon="checkmark-done" onPress={markAllRead} />
          ) : null}
        </View>
      </View>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <LoadingState message="Loading notifications..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title="You're all caught up"
          subtitle="Booking updates, order statuses, and farm alerts will appear here."
        />
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((n) => {
            const unread = !n.is_read;
            return (
              <Card
                key={n.id}
                style={[styles.card, unread && styles.cardUnread]}
              >
                <View style={styles.iconCol}>
                  <Ionicons
                    name={unread ? 'notifications' : 'notifications-outline'}
                    size={20}
                    color={unread ? colors.primaryMid : colors.textMuted}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.rowTop}>
                    <Text style={styles.title}>{n.title}</Text>
                    <StatusPill label={n.type} />
                  </View>
                  <Text style={styles.body}>{n.body}</Text>
                  <Text style={styles.date}>{formatDate(n.created_at)}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {unread ? (
                    <Button label="Read" size="sm" variant="secondary" onPress={() => markRead(n.id)} />
                  ) : null}
                  <Button label="Delete" size="sm" variant="ghost" onPress={() => remove(n.id)} />
                </View>
              </Card>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 32 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cardUnread: { borderColor: colors.primaryLight, backgroundColor: colors.primaryTint },
  iconCol: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  body: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  date: { fontSize: 11, color: colors.textMuted },
});
