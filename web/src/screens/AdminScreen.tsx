import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { AdminStats, Advisor, AuditLog, KnowledgeDoc, User } from '../types/api';
import {
  Button,
  Card,
  ChipGroup,
  EmptyState,
  ErrorBanner,
  formatDate,
  Input,
  LoadingState,
  ModalSheet,
  StatCard,
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

export function AdminScreen() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'overview' | 'users' | 'advisors' | 'knowledge' | 'logs'>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [advisors, setAdvisors] = useState<Advisor[]>([]);
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [docModal, setDocModal] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docSource, setDocSource] = useState('');
  const [docCat, setDocCat] = useState('');
  const [docAnimal, setDocAnimal] = useState('');

  const load = useCallback(async () => {
    if (!user || user.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [sRes, uRes, aRes, kRes, lRes] = await Promise.all([
        api.admin.stats(),
        api.admin.users(),
        api.advisors.list(),
        api.admin.knowledge.list(),
        api.admin.auditLogs(),
      ]);
      setStats(sRes.stats);
      setUsers(uRes.users);
      setAdvisors(aRes.advisors);
      setDocs(kRes.documents);
      setLogs(lRes.logs);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load admin console');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  if (!user || user.role !== 'admin') {
    return (
      <EmptyState
        icon="shield-outline"
        title="Admin Access Required"
        subtitle="Only administrators can access platform moderation and analytics."
      />
    );
  }

  const toggleUserActive = async (u: User) => {
    try {
      await api.admin.setUserStatus(u.id, !u.is_active);
      showToast('User status updated', 'success');
      load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update user', 'error');
    }
  };

  const toggleAdvisorVerified = async (a: Advisor) => {
    try {
      await api.admin.verifyAdvisor(a.id, !a.is_verified);
      showToast(a.is_verified ? 'Advisor verification removed' : 'Advisor verified', 'success');
      load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update advisor', 'error');
    }
  };

  const createKnowledgeDoc = async () => {
    if (!docTitle.trim()) {
      showToast('Title is required', 'error');
      return;
    }
    try {
      await api.admin.knowledge.create({
        title: docTitle.trim(),
        source: docSource.trim() || null,
        category: docCat.trim() || null,
        animal_type: docAnimal.trim() || null,
      });
      setDocModal(false);
      setDocTitle('');
      setDocSource('');
      setDocCat('');
      setDocAnimal('');
      showToast('Knowledge document added', 'success');
      load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to create document', 'error');
    }
  };

  const deleteDoc = async (id: number) => {
    try {
      await api.admin.knowledge.remove(id);
      showToast('Document removed', 'success');
      load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to delete document', 'error');
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.toolbar}>
        <ChipGroup
          options={[
            { label: 'Overview', value: 'overview' },
            { label: `Users (${users.length})`, value: 'users' },
            { label: `Advisors (${advisors.length})`, value: 'advisors' },
            { label: `AI Guides (${docs.length})`, value: 'knowledge' },
            { label: 'Activity', value: 'logs' },
          ]}
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
        />
        <Button label="Add Guide" icon="add" onPress={() => setDocModal(true)} />
      </View>

      <ErrorBanner message={error} onRetry={load} />

      {loading ? (
        <LoadingState message="Loading admin console..." />
      ) : tab === 'overview' && stats ? (
        <View style={styles.statsGrid}>
          <StatCard icon="people-outline" label="Total Users" value={stats.total_users} />
          <StatCard icon="leaf-outline" label="Farmers" value={stats.total_farmers} />
          <StatCard icon="checkmark-circle-outline" label="Verified Advisors" value={stats.verified_advisors} />
          <StatCard icon="paw-outline" label="Active Animals" value={stats.active_animals} />
          <StatCard icon="calendar-outline" label="Bookings" value={stats.total_bookings} />
          <StatCard icon="receipt-outline" label="Orders" value={stats.total_orders} />
          <StatCard icon="briefcase-outline" label="Open Jobs" value={stats.open_jobs} />
          <StatCard icon="school-outline" label="Materials" value={stats.published_materials} />
        </View>
      ) : tab === 'users' ? (
        <View style={{ gap: 10 }}>
          {users.map((u) => (
            <Card key={u.id} style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{u.full_name}</Text>
                <Text style={styles.sub}>
                  {u.email} • {u.phone_number}
                </Text>
              </View>
              <StatusPill label={u.role} />
              <StatusPill label={u.is_active ? 'active' : 'inactive'} status={u.is_active ? 'active' : 'closed'} />
              <Button
                label={u.is_active ? 'Deactivate' : 'Activate'}
                size="sm"
                variant={u.is_active ? 'outline' : 'primary'}
                onPress={() => toggleUserActive(u)}
              />
            </Card>
          ))}
        </View>
      ) : tab === 'advisors' ? (
        advisors.length === 0 ? (
          <EmptyState icon="medkit-outline" title="No advisors registered yet" />
        ) : (
          <View style={{ gap: 10 }}>
            {advisors.map((a) => (
              <Card key={a.id} style={styles.rowCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{a.full_name || `Advisor #${a.id}`}</Text>
                  <Text style={styles.sub}>
                    {a.specialization || 'General Veterinary'} • {a.location || 'Location unset'}
                  </Text>
                </View>
                <StatusPill
                  label={a.is_verified ? 'verified' : 'unverified'}
                  status={a.is_verified ? 'verified' : 'pending'}
                />
                <Button
                  label={a.is_verified ? 'Unverify' : 'Verify Advisor'}
                  size="sm"
                  variant={a.is_verified ? 'outline' : 'primary'}
                  onPress={() => toggleAdvisorVerified(a)}
                />
              </Card>
            ))}
          </View>
        )
      ) : tab === 'knowledge' ? (
        docs.length === 0 ? (
          <EmptyState icon="library-outline" title="No knowledge documents" />
        ) : (
          <View style={{ gap: 10 }}>
            {docs.map((d) => (
              <Card key={d.id} style={styles.rowCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{d.title}</Text>
                  <Text style={styles.sub}>
                    {d.category || 'General'} • {d.animal_type || 'All animals'}
                  </Text>
                </View>
                <Button label="Delete" size="sm" variant="danger" onPress={() => deleteDoc(d.id)} />
              </Card>
            ))}
          </View>
        )
      ) : (
        <View style={{ gap: 8 }}>
          {logs.map((l) => (
            <Card key={l.id} style={styles.rowCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{l.action}</Text>
                <Text style={styles.sub}>
                  {l.full_name || l.email || 'System'} • {l.entity_type || 'entity'} #{l.entity_id || '—'}
                </Text>
              </View>
              <Text style={styles.sub}>{formatDate(l.created_at)}</Text>
            </Card>
          ))}
        </View>
      )}

      <ModalSheet visible={docModal} title="Add Knowledge Document" onClose={() => setDocModal(false)}>
        <Input label="Title *" value={docTitle} onChangeText={setDocTitle} />
        <Input label="Source" value={docSource} onChangeText={setDocSource} />
        <Input label="Category" value={docCat} onChangeText={setDocCat} />
        <Input label="Animal Type" value={docAnimal} onChangeText={setDocAnimal} />
        <Button label="Create Document" onPress={createKnowledgeDoc} />
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 32 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderRadius: radii.lg },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textMuted },
});
