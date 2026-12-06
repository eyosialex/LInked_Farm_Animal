import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  AdvisorBooking,
  Animal,
  Farm,
  FarmJob,
  LearningMaterial,
  Order,
  Product,
} from '../types/api';
import {
  Button,
  Card,
  EmptyState,
  formatCurrency,
  formatDate,
  LoadingState,
  SectionHeader,
  StatCard,
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

const LOGO = require('../../assets/linkedfarm-logo.jpg');

const SPECIES_COLORS: Record<string, string> = {
  cattle: '#15803D',
  sheep: '#0284C7',
  goat: '#D97706',
  poultry: '#7C3AED',
  pig: '#DB2777',
  other: '#4B6153',
};

const QUICK_TOPICS = [
  'Milk yield drop in cows',
  'Vaccination schedule for calves',
  'Balanced sheep feeding ration',
  'Poultry coop hygiene checklist',
];

export type NavRoute =
  | 'dashboard'
  | 'farms'
  | 'animals'
  | 'ai'
  | 'advisors'
  | 'marketplace'
  | 'jobs'
  | 'learning'
  | 'notifications'
  | 'profile'
  | 'admin';

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardScreen({
  onNavigate,
  onAskAiQuick,
}: {
  onNavigate: (route: NavRoute) => void;
  onAskAiQuick: (question: string) => void;
}) {
  const { user, unreadNotifications } = useAuth();
  const [loading, setLoading] = useState(true);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [bookings, setBookings] = useState<AdvisorBooking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [jobs, setJobs] = useState<FarmJob[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [guides, setGuides] = useState<LearningMaterial[]>([]);
  const [quickPrompt, setQuickPrompt] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [jobsRes, prodRes] = await Promise.all([
          api.jobs.list().catch(() => ({ jobs: [] })),
          api.marketplace.products().catch(() => ({ products: [] })),
        ]);
        if (!active) return;
        setJobs(jobsRes.jobs);
        setProducts(prodRes.products);

        if (user) {
          const ordRes = await api.marketplace.orders.list().catch(() => ({ orders: [] }));
          if (active) setOrders(ordRes.orders);

          if (user.role === 'farmer') {
            const [fRes, aRes, bRes, gRes] = await Promise.all([
              api.farms.list().catch(() => ({ farms: [] })),
              api.animals.list().catch(() => ({ animals: [] })),
              api.advisors.bookings.list().catch(() => ({ bookings: [] })),
              api.learning.forMyAnimals().catch(() => ({ species: [], categories: [], materials: [] })),
            ]);
            if (active) {
              setFarms(fRes.farms);
              setAnimals(aRes.animals);
              setBookings(bRes.bookings);
              setGuides(gRes.materials);
            }
          } else if (user.role === 'advisor') {
            const bRes = await api.advisors.bookings.list().catch(() => ({ bookings: [] }));
            if (active) setBookings(bRes.bookings);
          } else {
            const gRes = await api.learning.list().catch(() => ({ materials: [] }));
            if (active) setGuides(gRes.materials);
          }
        } else {
          const gRes = await api.learning.list().catch(() => ({ materials: [] }));
          if (active) setGuides(gRes.materials);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [user]);

  const firstName = user ? user.full_name.split(' ')[0] : 'Guest';

  const speciesStats = useMemo(() => {
    const counts: Record<string, number> = {};
    animals.forEach((a) => {
      const sp = (a.species || 'other').toLowerCase();
      counts[sp] = (counts[sp] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([species, count]) => ({
        species,
        count,
        pct: animals.length > 0 ? Math.round((count / animals.length) * 100) : 0,
        color: SPECIES_COLORS[species] || SPECIES_COLORS.other,
      }))
      .sort((a, b) => b.count - a.count);
  }, [animals]);

  const attentionAnimals = useMemo(
    () => animals.filter((a) => a.status === 'sick' || a.status === 'pregnant'),
    [animals]
  );

  const pendingAccessBookings = useMemo(
    () => bookings.filter((b) => b.animal_access_status === 'requested'),
    [bookings]
  );

  const handleQuickPrompt = (preset?: string) => {
    const q = (preset ?? quickPrompt).trim();
    if (!q) return;
    if (!preset) setQuickPrompt('');
    onAskAiQuick(q);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* LinkedFarm Hero Command Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroHeaderRow}>
          <View style={styles.heroBrandLeft}>
            <View style={styles.heroLogoBox}>
              <Image source={LOGO} style={styles.heroLogoImg} resizeMode="contain" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Text style={styles.heroBrandTitle}>LinkedFarm</Text>
                {user ? (
                  <StatusPill
                    label={user.role}
                    customBg="rgba(134, 239, 172, 0.2)"
                    customFg="#86EFAC"
                  />
                ) : null}
                {unreadNotifications > 0 ? (
                  <Pressable onPress={() => onNavigate('notifications')} style={styles.alertChip}>
                    <Ionicons name="notifications" size={12} color="#FEF3C7" />
                    <Text style={styles.alertChipText}>{unreadNotifications} new alerts</Text>
                  </Pressable>
                ) : null}
              </View>
              <Text style={styles.heroTitle}>
                {getGreeting()}, {firstName}
              </Text>
              <Text style={styles.heroSub}>
                Ask your AI Farm Assistant anything or jump straight into your daily tasks.
              </Text>
            </View>
          </View>
        </View>

        {/* Quick AI Search Input */}
        <View style={styles.promptBox}>
          <Ionicons name="sparkles" size={18} color={colors.primaryMid} />
          <TextInput
            style={styles.promptInput}
            placeholder="Ask about animal symptoms, feed rations, breeding, or farm care..."
            placeholderTextColor={colors.textMuted}
            value={quickPrompt}
            onChangeText={setQuickPrompt}
            onSubmitEditing={() => handleQuickPrompt()}
          />
          <Button label="Ask AI" size="sm" icon="send" onPress={() => handleQuickPrompt()} />
        </View>

        {/* Quick Topic Chips + Direct Shortcuts */}
        <View style={styles.heroActionRow}>
          <View style={styles.chipWrap}>
            {QUICK_TOPICS.map((t) => (
              <Pressable key={t} onPress={() => handleQuickPrompt(t)} style={styles.topicChip}>
                <Text style={styles.topicChipText}>{t}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.quickNavRow}>
            {user?.role === 'farmer' ? (
              <Pressable onPress={() => onNavigate('animals')} style={styles.quickNavBtn}>
                <Ionicons name="add-circle-outline" size={15} color="#FFFFFF" />
                <Text style={styles.quickNavText}>Animals</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => onNavigate('advisors')} style={styles.quickNavBtn}>
              <Ionicons name="medkit-outline" size={15} color="#FFFFFF" />
              <Text style={styles.quickNavText}>Book Vet</Text>
            </Pressable>
            <Pressable onPress={() => onNavigate('marketplace')} style={styles.quickNavBtn}>
              <Ionicons name="cart-outline" size={15} color="#FFFFFF" />
              <Text style={styles.quickNavText}>Shop</Text>
            </Pressable>
            <Pressable onPress={() => onNavigate('learning')} style={styles.quickNavBtn}>
              <Ionicons name="newspaper-outline" size={15} color="#FFFFFF" />
              <Text style={styles.quickNavText}>Guides</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {loading ? (
        <LoadingState message="Loading your dashboard..." />
      ) : (
        <>
          {/* Pending Animal Access Banner for Farmers */}
          {user?.role === 'farmer' && pendingAccessBookings.length > 0 ? (
            <Pressable onPress={() => onNavigate('advisors')} style={styles.actionBanner}>
              <Ionicons name="shield-half-outline" size={20} color={colors.warning} />
              <View style={{ flex: 1 }}>
                <Text style={styles.actionBannerTitle}>
                  {pendingAccessBookings.length} vet visit request(s) asking for animal status permission
                </Text>
                <Text style={styles.actionBannerSub}>
                  Open Vets & Advisors to grant access and share your animal's status.
                </Text>
              </View>
              <Button
                label="Review"
                size="sm"
                onPress={() => onNavigate('advisors')}
              />
            </Pressable>
          ) : null}

          {/* KPI Stat Cards */}
          <View style={styles.statsGrid}>
            {user?.role === 'farmer' ? (
              <>
                <StatCard
                  icon="business-outline"
                  label="Farms"
                  value={farms.length}
                  hint="Registered properties"
                  onPress={() => onNavigate('farms')}
                />
                <StatCard
                  icon="paw-outline"
                  label="Total Livestock"
                  value={animals.length}
                  hint={`${animals.filter((a) => a.status === 'active').length} healthy`}
                  onPress={() => onNavigate('animals')}
                />
                <StatCard
                  icon="medkit-outline"
                  label="Care Watch"
                  value={attentionAnimals.length}
                  hint={attentionAnimals.length > 0 ? 'Sick or pregnant' : 'All herd stable'}
                  accentColor={attentionAnimals.length > 0 ? colors.danger : colors.primaryMid}
                  onPress={() => onNavigate('animals')}
                />
                <StatCard
                  icon="calendar-outline"
                  label="Vet Visits"
                  value={bookings.length}
                  hint={`${bookings.filter((b) => b.status === 'pending').length} pending`}
                  accentColor="#0284C7"
                  onPress={() => onNavigate('advisors')}
                />
              </>
            ) : user?.role === 'admin' ? (
              <StatCard
                icon="shield-checkmark-outline"
                label="Admin Console"
                value="Manage"
                hint="Users, guides & activity"
                accentColor="#059669"
                onPress={() => onNavigate('admin')}
              />
            ) : null}

            <StatCard
              icon="storefront-outline"
              label="Marketplace"
              value={products.length}
              hint="Feed & farm supplies"
              accentColor="#D97706"
              onPress={() => onNavigate('marketplace')}
            />
            <StatCard
              icon="briefcase-outline"
              label="Open Jobs"
              value={jobs.length}
              hint="Farm opportunities"
              accentColor="#7C3AED"
              onPress={() => onNavigate('jobs')}
            />
            {user ? (
              <StatCard
                icon="receipt-outline"
                label="My Orders"
                value={orders.length}
                hint={`${orders.filter((o) => o.status === 'pending').length} active`}
                onPress={() => onNavigate('marketplace')}
              />
            ) : null}
          </View>

          {/* Farmer Herd Insights Row */}
          {user?.role === 'farmer' ? (
            <View style={styles.twoCol}>
              {/* Herd Composition Card */}
              <Card style={{ flex: 1, minWidth: 300, gap: 14 }}>
                <SectionHeader
                  title="Herd Overview"
                  subtitle={`${animals.length} animal(s) across ${farms.length} farm(s)`}
                  action={
                    <Button
                      label="Manage Herd"
                      size="sm"
                      variant="ghost"
                      onPress={() => onNavigate('animals')}
                    />
                  }
                />
                {animals.length === 0 ? (
                  <EmptyState
                    icon="paw-outline"
                    title="No animals registered yet"
                    subtitle="Add a farm and register your cattle, sheep, goats, or poultry."
                    action={
                      <Button label="Add Farm" size="sm" onPress={() => onNavigate('farms')} />
                    }
                  />
                ) : (
                  <>
                    {/* Stacked Proportion Bar */}
                    <View style={styles.proportionBar}>
                      {speciesStats.map((s) => (
                        <View
                          key={s.species}
                          style={{
                            flex: s.count,
                            backgroundColor: s.color,
                            height: '100%',
                          }}
                        />
                      ))}
                    </View>

                    <View style={styles.speciesGrid}>
                      {speciesStats.map((s) => (
                        <View key={s.species} style={styles.speciesChip}>
                          <View style={[styles.speciesDot, { backgroundColor: s.color }]} />
                          <Text style={styles.speciesName}>{s.species}</Text>
                          <Text style={styles.speciesCount}>
                            {s.count} ({s.pct}%)
                          </Text>
                        </View>
                      ))}
                    </View>

                    <View style={{ gap: 8 }}>
                      {(attentionAnimals.length > 0 ? attentionAnimals : animals)
                        .slice(0, 4)
                        .map((a) => (
                          <Pressable
                            key={a.id}
                            onPress={() => onNavigate('animals')}
                            style={styles.listRow}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={styles.listTitle}>
                                {a.name || a.tag_id || `${a.species} #${a.id}`}
                              </Text>
                              <Text style={styles.listSub}>
                                {a.species}
                                {a.breed ? ` • ${a.breed}` : ''}
                                {a.farm_name ? ` • ${a.farm_name}` : ''}
                              </Text>
                            </View>
                            <StatusPill label={a.status} />
                          </Pressable>
                        ))}
                    </View>
                  </>
                )}
              </Card>

              {/* Vet Visits & Guides For Your Herd */}
              <View style={{ flex: 1, minWidth: 300, gap: 16 }}>
                <Card style={{ gap: 10 }}>
                  <SectionHeader
                    title="Recent Vet Visits"
                    action={
                      <Button
                        label="All Visits"
                        size="sm"
                        variant="ghost"
                        onPress={() => onNavigate('advisors')}
                      />
                    }
                  />
                  {bookings.length === 0 ? (
                    <Text style={styles.emptyInline}>
                      No vet visits booked yet. Book an advisor whenever an animal needs checkup.
                    </Text>
                  ) : (
                    bookings.slice(0, 3).map((b) => (
                      <Pressable
                        key={b.id}
                        onPress={() => onNavigate('advisors')}
                        style={styles.listRow}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.listTitle}>
                            {b.advisor_name || `Advisor #${b.advisor_id}`}
                            {b.animal_name || b.animal_species
                              ? ` • ${b.animal_name || b.animal_species}`
                              : ''}
                          </Text>
                          <Text style={styles.listSub}>
                            {formatDate(b.preferred_date)} • {b.booking_type.replace(/_/g, ' ')}
                          </Text>
                        </View>
                        <StatusPill label={b.status} />
                      </Pressable>
                    ))
                  )}
                </Card>

                <Card style={{ gap: 10 }}>
                  <SectionHeader
                    title="Articles For Your Animals"
                    action={
                      <Button
                        label="Open Library"
                        size="sm"
                        variant="ghost"
                        onPress={() => onNavigate('learning')}
                      />
                    }
                  />
                  {guides.length === 0 ? (
                    <Text style={styles.emptyInline}>
                      Advisor guides matched to your animals will appear here.
                    </Text>
                  ) : (
                    guides.slice(0, 3).map((g) => (
                      <Pressable
                        key={g.id}
                        onPress={() => onNavigate('learning')}
                        style={styles.listRow}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.listTitle} numberOfLines={1}>
                            {g.title}
                          </Text>
                          <Text style={styles.listSub}>
                            {g.category.replace(/_/g, ' ')} • {g.author_name || 'Advisor'}
                          </Text>
                        </View>
                        {g.matches_my_animals ? (
                          <StatusPill label="For You" status="active" />
                        ) : (
                          <StatusPill label={g.content_type} />
                        )}
                      </Pressable>
                    ))
                  )}
                </Card>
              </View>
            </View>
          ) : null}

          {/* Marketplace & Open Jobs Row */}
          <View style={styles.twoCol}>
            <Card style={{ flex: 1, minWidth: 300 }}>
              <SectionHeader
                title="Marketplace Highlights"
                action={
                  <Button
                    label="Browse Shop"
                    size="sm"
                    variant="ghost"
                    onPress={() => onNavigate('marketplace')}
                  />
                }
              />
              {products.length === 0 ? (
                <EmptyState
                  icon="storefront-outline"
                  title="No products listed yet"
                  subtitle="Feed, medicines, and farm supplies will appear here."
                />
              ) : (
                <View style={{ gap: 10 }}>
                  {products.slice(0, 4).map((p) => (
                    <Pressable
                      key={p.id}
                      onPress={() => onNavigate('marketplace')}
                      style={styles.listRow}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.listTitle}>{p.name}</Text>
                        <Text style={styles.listSub}>
                          {p.category} • {p.seller_name || 'Seller'}
                        </Text>
                      </View>
                      <Text style={styles.priceText}>{formatCurrency(p.price)}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </Card>

            <Card style={{ flex: 1, minWidth: 300 }}>
              <SectionHeader
                title="Open Farm Jobs"
                action={
                  <Button
                    label="View Jobs"
                    size="sm"
                    variant="ghost"
                    onPress={() => onNavigate('jobs')}
                  />
                }
              />
              {jobs.length === 0 ? (
                <EmptyState icon="briefcase-outline" title="No open jobs right now" />
              ) : (
                <View style={{ gap: 10 }}>
                  {jobs.slice(0, 4).map((j) => (
                    <Pressable
                      key={j.id}
                      onPress={() => onNavigate('jobs')}
                      style={styles.listRow}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.listTitle}>{j.title}</Text>
                        <Text style={styles.listSub}>
                          {j.location || 'On-farm'} • {j.compensation || 'Negotiable'}
                        </Text>
                      </View>
                      <StatusPill label={j.job_type} />
                    </Pressable>
                  ))}
                </View>
              )}
            </Card>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
    paddingBottom: 32,
  },
  heroCard: {
    backgroundColor: colors.sidebarBg,
    borderRadius: radii.xl,
    padding: 24,
    gap: 16,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroBrandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  heroLogoBox: {
    width: 68,
    height: 68,
    borderRadius: 16,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.35)',
    overflow: 'hidden',
    padding: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLogoImg: {
    width: '100%',
    height: '100%',
  },
  heroBrandTitle: {
    color: '#86EFAC',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 2,
  },
  heroSub: {
    color: '#BFD4C7',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  alertChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(245, 158, 11, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.pill,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  alertChipText: {
    color: '#FEF3C7',
    fontSize: 11,
    fontWeight: '700',
  },
  promptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  promptInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
  },
  heroActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  topicChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radii.pill,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  topicChipText: {
    color: '#D5E5DA',
    fontSize: 12,
    fontWeight: '600',
  },
  quickNavRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryMid,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.md,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  quickNavText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  actionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: radii.lg,
    padding: 14,
  },
  actionBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.warning,
  },
  actionBannerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  twoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    alignItems: 'flex-start',
  },
  proportionBar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: colors.border,
    gap: 2,
  },
  speciesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  speciesChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  speciesDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  speciesName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    textTransform: 'capitalize',
  },
  speciesCount: {
    fontSize: 12,
    color: colors.textMuted,
  },
  emptyInline: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 19,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  listTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  listSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryMid,
  },
});
