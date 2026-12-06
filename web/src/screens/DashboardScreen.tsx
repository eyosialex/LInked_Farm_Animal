import React, { useEffect, useState } from 'react';
import {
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
import { AdvisorBooking, Animal, Farm, FarmJob, Order, Product } from '../types/api';
import {
  Button,
  Card,
  EmptyState,
  formatCurrency,
  LoadingState,
  SectionHeader,
  StatCard,
  StatusPill,
} from '../components/ui';
import { colors, radii } from '../theme/tokens';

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

export function DashboardScreen({
  onNavigate,
  onAskAiQuick,
}: {
  onNavigate: (route: NavRoute) => void;
  onAskAiQuick: (question: string) => void;
}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [bookings, setBookings] = useState<AdvisorBooking[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [jobs, setJobs] = useState<FarmJob[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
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
            const [fRes, aRes, bRes] = await Promise.all([
              api.farms.list().catch(() => ({ farms: [] })),
              api.animals.list().catch(() => ({ animals: [] })),
              api.advisors.bookings.list().catch(() => ({ bookings: [] })),
            ]);
            if (active) {
              setFarms(fRes.farms);
              setAnimals(aRes.animals);
              setBookings(bRes.bookings);
            }
          } else if (user.role === 'advisor') {
            const bRes = await api.advisors.bookings.list().catch(() => ({ bookings: [] }));
            if (active) setBookings(bRes.bookings);
          }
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

  const handleQuickPrompt = () => {
    const q = quickPrompt.trim();
    if (!q) return;
    setQuickPrompt('');
    onAskAiQuick(q);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero AI Assistant Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.heroBadge}>
            <Ionicons name="sparkles" size={14} color="#FEF3C7" />
            <Text style={styles.heroBadgeText}>AI FARM ASSISTANT</Text>
          </View>
          {user ? (
            <StatusPill label={user.role} customBg="rgba(255,255,255,0.16)" customFg="#FFFFFF" />
          ) : null}
        </View>

        <Text style={styles.heroTitle}>Hello, {firstName}</Text>
        <Text style={styles.heroSub}>
          Ask a quick question about animal health, feeding, or breeding.
        </Text>

        <View style={styles.promptBox}>
          <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.promptInput}
            placeholder="e.g. My dairy cow is eating less today..."
            placeholderTextColor={colors.textMuted}
            value={quickPrompt}
            onChangeText={setQuickPrompt}
            onSubmitEditing={handleQuickPrompt}
          />
          <Button label="Ask" size="sm" icon="send" onPress={handleQuickPrompt} />
        </View>
      </View>

      {loading ? (
        <LoadingState message="Loading your farm summary..." />
      ) : (
        <>
          {/* Summary Cards */}
          <View style={styles.statsGrid}>
            {user?.role === 'farmer' ? (
              <>
                <StatCard
                  icon="business-outline"
                  label="Farms"
                  value={farms.length}
                  onPress={() => onNavigate('farms')}
                />
                <StatCard
                  icon="paw-outline"
                  label="Animals"
                  value={animals.length}
                  hint={`${animals.filter((a) => a.status === 'active').length} healthy`}
                  onPress={() => onNavigate('animals')}
                />
                <StatCard
                  icon="calendar-outline"
                  label="Vet Visits"
                  value={bookings.length}
                  accentColor="#0284C7"
                  onPress={() => onNavigate('advisors')}
                />
              </>
            ) : user?.role === 'advisor' ? (
              <StatCard
                icon="calendar-outline"
                label="Visits & Calls"
                value={bookings.length}
                hint={`${bookings.filter((b) => b.status === 'pending').length} pending`}
                accentColor="#0284C7"
                onPress={() => onNavigate('advisors')}
              />
            ) : user?.role === 'admin' ? (
              <StatCard
                icon="shield-checkmark-outline"
                label="Admin Console"
                value="Manage"
                hint="Users, advisors & AI guides"
                accentColor="#059669"
                onPress={() => onNavigate('admin')}
              />
            ) : null}

            <StatCard
              icon="storefront-outline"
              label="Marketplace"
              value={products.length}
              hint="Products available"
              accentColor="#D97706"
              onPress={() => onNavigate('marketplace')}
            />
            <StatCard
              icon="briefcase-outline"
              label="Open Jobs"
              value={jobs.length}
              accentColor="#7C3AED"
              onPress={() => onNavigate('jobs')}
            />
            {user ? (
              <StatCard
                icon="receipt-outline"
                label="Orders"
                value={orders.length}
                onPress={() => onNavigate('marketplace')}
              />
            ) : null}
          </View>

          {/* Clean Two-Column Summary */}
          <View style={styles.twoCol}>
            {user?.role === 'farmer' ? (
              <Card style={{ flex: 1, minWidth: 300 }}>
                <SectionHeader
                  title="Your Animals"
                  action={
                    <Button
                      label="View All"
                      size="sm"
                      variant="ghost"
                      onPress={() => onNavigate('animals')}
                    />
                  }
                />
                {animals.length === 0 ? (
                  <EmptyState
                    icon="paw-outline"
                    title="No animals added yet"
                    subtitle="Add a farm first, then register your animals."
                    action={
                      <Button
                        label="Add a Farm"
                        size="sm"
                        onPress={() => onNavigate('farms')}
                      />
                    }
                  />
                ) : (
                  <View style={{ gap: 10 }}>
                    {animals.slice(0, 5).map((a) => (
                      <Pressable
                        key={a.id}
                        onPress={() => onNavigate('animals')}
                        style={styles.listRow}
                      >
                        <View>
                          <Text style={styles.listTitle}>
                            {a.name || a.tag_id || `${a.species} #${a.id}`}
                          </Text>
                          <Text style={styles.listSub}>
                            {a.species} {a.breed ? `• ${a.breed}` : ''} {a.farm_name ? `• ${a.farm_name}` : ''}
                          </Text>
                        </View>
                        <StatusPill label={a.status} />
                      </Pressable>
                    ))}
                  </View>
                )}
              </Card>
            ) : (
              <Card style={{ flex: 1, minWidth: 300 }}>
                <SectionHeader
                  title="Open Farm Jobs"
                  action={
                    <Button
                      label="View All"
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
                    {jobs.slice(0, 5).map((j) => (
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
            )}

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
                  {products.slice(0, 5).map((p) => (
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
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  heroBadgeText: {
    color: '#FDE68A',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  heroSub: {
    color: '#BFD4C7',
    fontSize: 14,
    lineHeight: 20,
  },
  promptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 4,
  },
  promptInput: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    paddingVertical: 8,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : {}),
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
