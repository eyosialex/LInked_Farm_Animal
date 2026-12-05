import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import { LearningMaterial, LearningProgress } from '../types/api';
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
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

const CATEGORIES = [
  { label: 'All', value: 'all' },
  { label: 'Animal Health', value: 'animal_health' },
  { label: 'Nutrition', value: 'nutrition' },
  { label: 'Breeding', value: 'breeding' },
  { label: 'Cattle', value: 'cattle' },
  { label: 'Goats', value: 'goats' },
  { label: 'Sheep', value: 'sheep' },
  { label: 'Poultry', value: 'poultry' },
  { label: 'Housing', value: 'housing' },
  { label: 'Hygiene', value: 'hygiene' },
  { label: 'Farm Management', value: 'farm_management' },
];

export function LearningScreen() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const canCreate = user?.role === 'advisor' || user?.role === 'admin';
  const isFarmer = user?.role === 'farmer';

  const [tab, setTab] = useState<'for_me' | 'all' | 'mine'>(
    canCreate ? 'mine' : isFarmer ? 'for_me' : 'all'
  );
  const [materials, setMaterials] = useState<LearningMaterial[]>([]);
  const [forMeMaterials, setForMeMaterials] = useState<LearningMaterial[]>([]);
  const [mySpecies, setMySpecies] = useState<string[]>([]);
  const [myMaterials, setMyMaterials] = useState<LearningMaterial[]>([]);
  const [progress, setProgress] = useState<LearningProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<LearningMaterial | null>(null);

  // Create / Edit article modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<LearningMaterial | null>(null);
  const [mTitle, setMTitle] = useState('');
  const [mDesc, setMDesc] = useState('');
  const [mType, setMType] = useState('article');
  const [mCat, setMCat] = useState('animal_health');
  const [mUrl, setMUrl] = useState('');
  const [mBody, setMBody] = useState('');
  const [mDuration, setMDuration] = useState('5');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!canCreate && tab === 'mine') setTab(isFarmer ? 'for_me' : 'all');
    if (!isFarmer && tab === 'for_me') setTab(canCreate ? 'mine' : 'all');
  }, [canCreate, isFarmer, tab]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const mRes = await api.learning.list({
        category: category !== 'all' ? category : undefined,
        search: search.trim() || undefined,
      });
      setMaterials(mRes.materials);

      if (canCreate) {
        const myRes = await api.learning.myPosted().catch(() => ({ materials: [] }));
        setMyMaterials(myRes.materials);
      }
      if (isFarmer) {
        const [fRes, pRes] = await Promise.all([
          api.learning.forMyAnimals().catch(() => ({ species: [], categories: [], materials: [] })),
          api.learning.myProgress().catch(() => ({ progress: [] })),
        ]);
        setMySpecies(fRes.species);
        setForMeMaterials(fRes.materials);
        setProgress(pRes.progress);
      } else if (user && !canCreate) {
        const pRes = await api.learning.myProgress().catch(() => ({ progress: [] }));
        setProgress(pRes.progress);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load articles');
    } finally {
      setLoading(false);
    }
  }, [category, search, user, canCreate, isFarmer]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getProgress = (materialId: number) =>
    progress.find((p) => p.material_id === materialId);

  const markProgress = async (materialId: number, pct: number) => {
    if (!user) {
      showToast('Sign in to save progress', 'info');
      return;
    }
    try {
      await api.learning.updateProgress(materialId, pct);
      showToast(`Progress saved (${pct}%)`, 'success');
      const pRes = await api.learning.myProgress();
      setProgress(pRes.progress);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to update progress', 'error');
    }
  };

  const openEditor = (article?: LearningMaterial) => {
    setEditing(article || null);
    setMTitle(article?.title || '');
    setMDesc(article?.description || '');
    setMType(article?.content_type || 'article');
    setMCat(article?.category || 'animal_health');
    setMUrl(article?.content_url || '');
    setMBody(article?.content_body || '');
    setMDuration(article?.duration_minutes ? String(article.duration_minutes) : '5');
    setEditorOpen(true);
  };

  const saveArticle = async () => {
    if (!mTitle.trim() || (!mBody.trim() && !mUrl.trim())) {
      showToast('Title and article content (or link) are required', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: mTitle.trim(),
        description: mDesc.trim() || null,
        content_type: mType,
        category: mCat,
        content_url: mUrl.trim() || null,
        content_body: mBody.trim() || null,
        duration_minutes: mDuration ? Number(mDuration) : null,
        is_published: 1,
      };
      if (editing) {
        await api.learning.update(editing.id, payload);
        showToast('Article updated', 'success');
      } else {
        const res = await api.learning.create(payload);
        const count = res.notified_farmers ?? 0;
        const speciesLabel = res.target_species ? `${res.target_species} ` : '';
        showToast(
          count > 0
            ? `Published and sent to ${count} ${speciesLabel}farmer(s)!`
            : res.target_species
              ? `Published for ${res.target_species} farmers!`
              : 'Article published for farmers!',
          'success'
        );
      }
      setEditorOpen(false);
      setEditing(null);
      loadData();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to publish article', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteArticle = async (id: number) => {
    try {
      await api.learning.remove(id);
      if (selected?.id === id) setSelected(null);
      showToast('Article removed', 'success');
      loadData();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Failed to remove article', 'error');
    }
  };

  const displayed =
    tab === 'mine' && canCreate
      ? myMaterials
      : tab === 'for_me' && isFarmer
        ? forMeMaterials
        : materials;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {canCreate ? (
        <View style={styles.toolbar}>
          <ChipGroup
            options={[
              { label: `My Posted Articles (${myMaterials.length})`, value: 'mine' },
              { label: `All Farmer Articles (${materials.length})`, value: 'all' },
            ]}
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
          />
          <Button
            label="Post Article to Farmers"
            icon="send-outline"
            onPress={() => openEditor()}
          />
        </View>
      ) : isFarmer ? (
        <View style={styles.toolbar}>
          <ChipGroup
            options={[
              {
                label:
                  mySpecies.length > 0
                    ? `For My Animals (${mySpecies.join(', ')})`
                    : 'For My Animals',
                value: 'for_me',
              },
              { label: `All Articles (${materials.length})`, value: 'all' },
            ]}
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
          />
        </View>
      ) : null}

      {tab === 'all' ? (
        <Card style={styles.filterCard}>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Input
                containerStyle={{ flex: 1, minWidth: 220, marginBottom: 0 }}
                icon="search-outline"
                placeholder="Search articles, videos, and farmer guides..."
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={loadData}
              />
              <Button label="Search" onPress={loadData} />
            </View>
            <ChipGroup options={CATEGORIES} value={category} onChange={setCategory} />
          </View>
        </Card>
      ) : null}

      <ErrorBanner message={error} onRetry={loadData} />

      {loading ? (
        <LoadingState message="Loading articles..." />
      ) : displayed.length === 0 ? (
        <EmptyState
          icon="newspaper-outline"
          title={tab === 'mine' ? 'No articles posted yet' : 'No articles found'}
          subtitle={
            canCreate
              ? 'Write practical advice and push it directly to farmers as a notification.'
              : 'Articles and guides posted by advisors will appear here.'
          }
          action={
            canCreate ? (
              <Button label="Post First Article" icon="add" onPress={() => openEditor()} />
            ) : undefined
          }
        />
      ) : (
        <View style={styles.grid}>
          {displayed.map((m) => {
            const prog = getProgress(m.id);
            const pct = prog?.progress_percent ?? 0;
            const isOwner = canCreate && (user?.role === 'admin' || m.author_id === user?.id);
            return (
              <Card key={m.id} onPress={() => setSelected(m)} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.iconBox}>
                    <Ionicons
                      name={m.content_type === 'video' ? 'videocam-outline' : 'newspaper-outline'}
                      size={20}
                      color={colors.primaryMid}
                    />
                  </View>
                  <StatusPill label={m.category} />
                  {m.matches_my_animals ? (
                    <StatusPill label="For Your Herd" status="active" />
                  ) : null}
                  {m.duration_minutes ? (
                    <Text style={styles.duration}>{m.duration_minutes} min</Text>
                  ) : null}
                </View>

                <Text style={styles.title}>{m.title}</Text>
                <Text style={styles.desc} numberOfLines={3}>
                  {m.description || m.content_body || 'Practical farm care article.'}
                </Text>

                {prog ? (
                  <View style={{ gap: 4 }}>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pct}%` as any }]} />
                    </View>
                    <Text style={styles.progressText}>
                      {pct}% {prog.status.replace(/_/g, ' ')}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.footer}>
                  <View>
                    <Text style={styles.author}>{m.author_name || 'Advisor'}</Text>
                    <Text style={styles.dateText}>{formatDate(m.created_at)}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {isOwner ? (
                      <>
                        <Button label="Edit" size="sm" variant="outline" onPress={() => openEditor(m)} />
                        <Button label="Delete" size="sm" variant="ghost" onPress={() => deleteArticle(m.id)} />
                      </>
                    ) : (
                      <Button label="Read" size="sm" variant="secondary" onPress={() => setSelected(m)} />
                    )}
                  </View>
                </View>
              </Card>
            );
          })}
        </View>
      )}

      {/* Article Reader Modal */}
      <ModalSheet
        visible={!!selected}
        title={selected?.title || ''}
        subtitle={
          selected
            ? `${selected.category.replace(/_/g, ' ')} • ${selected.author_name || 'Advisor'}${
                selected.duration_minutes ? ` • ${selected.duration_minutes} min read` : ''
              }`
            : ''
        }
        width={680}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <View style={{ gap: 14 }}>
            {selected.description ? (
              <Text style={styles.readerLead}>{selected.description}</Text>
            ) : null}
            {selected.content_body ? (
              <View style={styles.readerBodyBox}>
                <Text style={styles.readerBody}>{selected.content_body}</Text>
              </View>
            ) : null}
            {selected.content_url ? (
              <Button
                label="Open External Link"
                variant="outline"
                icon="open-outline"
                onPress={() => Linking.openURL(selected.content_url!)}
              />
            ) : null}
            {user && !canCreate ? (
              <View style={styles.progressBarBox}>
                <Text style={styles.progressTitle}>Mark Reading Progress</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {[25, 50, 75, 100].map((pct) => (
                    <Button
                      key={pct}
                      label={pct === 100 ? 'Completed' : `${pct}%`}
                      size="sm"
                      variant={getProgress(selected.id)?.progress_percent === pct ? 'primary' : 'outline'}
                      onPress={() => markProgress(selected.id, pct)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </ModalSheet>

      {/* Post / Edit Article Modal */}
      <ModalSheet
        visible={editorOpen}
        title={editing ? 'Edit Article' : 'Post Article to Farmers'}
        subtitle={
          editing
            ? 'Update your published farmer article'
            : 'Publishing immediately pushes a notification alert to all farmers'
        }
        width={640}
        onClose={() => setEditorOpen(false)}
      >
        <Input
          label="Article Title *"
          placeholder="e.g. Preventing Mastitis During the Rainy Season"
          value={mTitle}
          onChangeText={setMTitle}
        />
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.author}>Format</Text>
          <ChipGroup
            options={[
              { label: 'Article', value: 'article' },
              { label: 'Guide', value: 'guide' },
              { label: 'Video', value: 'video' },
            ]}
            value={mType}
            onChange={setMType}
          />
        </View>
        <View style={{ marginBottom: 12 }}>
          <Text style={styles.author}>Target Topic / Animal Group</Text>
          <ChipGroup
            options={CATEGORIES.filter((c) => c.value !== 'all').map((c) => ({
              value: c.value,
              label: ['sheep', 'cattle', 'goats', 'poultry'].includes(c.value)
                ? `${c.label} (reaches ${c.value === 'goats' ? 'goat' : c.value} farmers)`
                : c.label,
            }))}
            value={mCat}
            onChange={setMCat}
          />
        </View>
        <Input
          label="Short Summary (shown in farmer alert)"
          placeholder="1-2 sentence overview for farmers"
          value={mDesc}
          onChangeText={setMDesc}
        />
        <Input
          label="Reading Time (minutes)"
          keyboardType="numeric"
          value={mDuration}
          onChangeText={setMDuration}
        />
        <Input
          label="Article Content *"
          multiline
          placeholder="Write clear, practical steps farmers can follow..."
          value={mBody}
          onChangeText={setMBody}
        />
        <Input
          label="Video / Reference Link (optional)"
          placeholder="https://..."
          value={mUrl}
          onChangeText={setMUrl}
        />
        <Button
          label={editing ? 'Save Changes' : 'Publish & Push to Farmers'}
          icon={editing ? 'checkmark' : 'send'}
          loading={submitting}
          onPress={saveArticle}
        />
      </ModalSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 32 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  filterCard: { padding: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  card: { flex: 1, minWidth: 280, maxWidth: 420, gap: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duration: { marginLeft: 'auto', fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  desc: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primaryMid,
  },
  progressText: { fontSize: 11, color: colors.primaryMid, fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  author: { fontSize: 12, fontWeight: '600', color: colors.textSecondary },
  dateText: { fontSize: 11, color: colors.textMuted },
  readerLead: { fontSize: 14, color: colors.textSecondary, fontWeight: '600', lineHeight: 20 },
  readerBodyBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  readerBody: { fontSize: 14, color: colors.text, lineHeight: 22 },
  progressBarBox: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  progressTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
});
