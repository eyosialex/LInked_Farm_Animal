import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, ErrorBanner, Input } from '../components/ui';
import { colors, elevatedShadow, radii } from '../theme/tokens';

const LOGO = require('../../assets/linkedfarm-logo.jpg');

const ROLES = [
  { id: 'farmer', label: 'Farmer', icon: 'leaf-outline' as const, desc: 'Manage farms & animals' },
  { id: 'advisor', label: 'Vet / Advisor', icon: 'medkit-outline' as const, desc: 'Offer farm visits' },
  { id: 'seller', label: 'Seller', icon: 'storefront-outline' as const, desc: 'Sell feed & supplies' },
  { id: 'worker', label: 'Farm Worker', icon: 'hammer-outline' as const, desc: 'Find farm work' },
];

export function AuthScreen({ onBrowsePublic }: { onBrowsePublic: () => void }) {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const { login, register, error, clearError } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('farmer');
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: 'login' | 'register') => {
    clearError();
    setMode(next);
  };

  const handleSubmit = async () => {
    clearError();
    if (!email.trim() || !password) {
      showToast('Please enter email and password', 'error');
      return;
    }
    if (mode === 'register' && (!fullName.trim() || !phone.trim())) {
      showToast('Please complete all fields', 'error');
      return;
    }

    setSubmitting(true);
    const ok =
      mode === 'login'
        ? await login(email.trim(), password)
        : await register({
            full_name: fullName.trim(),
            email: email.trim(),
            phone_number: phone.trim(),
            password,
            role,
          });
    setSubmitting(false);

    if (ok) {
      showToast(mode === 'login' ? 'Welcome back!' : 'Account created!', 'success');
    }
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.scrollContent, isWide && styles.scrollWide]}
    >
      <View style={[styles.shell, isWide && styles.shellWide]}>
        {/* Left Hero Panel */}
        <View style={[styles.hero, isWide && styles.heroWide]}>
          <View style={styles.brandShowcase}>
            <View style={styles.logoCard}>
              <Image source={LOGO} style={styles.logoImage} resizeMode="contain" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.brandName}>LinkedFarm</Text>
              <Text style={styles.brandTag}>Connected Livestock & Farm Care</Text>
            </View>
          </View>

          <View style={{ gap: 10 }}>
            <Text style={styles.heroTitle}>
              Everything you need to care for your animals in one place.
            </Text>
            <Text style={styles.heroDesc}>
              Track farms, livestock health, feeding, and breeding. Connect directly with verified vets, shop supplies, hire workers, and get tailored animal guides.
            </Text>
          </View>

          <View style={styles.featureGrid}>
            {[
              { icon: 'sparkles-outline' as const, title: 'AI Farm Assistant', sub: 'Instant advice for livestock health & feeding' },
              { icon: 'medkit-outline' as const, title: 'Vets & Advisors', sub: 'Book visits & share animal status securely' },
              { icon: 'storefront-outline' as const, title: 'Marketplace', sub: 'Feed, medicines, housing & equipment' },
              { icon: 'newspaper-outline' as const, title: 'Targeted Guides & Jobs', sub: 'Articles tailored to your herd & farm work' },
            ].map((f) => (
              <View key={f.title} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Ionicons name={f.icon} size={18} color="#86EFAC" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  <Text style={styles.featureSub}>{f.sub}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.heroFooter}>
            <Pressable onPress={onBrowsePublic} style={styles.publicBtn}>
              <Text style={styles.publicBtnText}>Explore Marketplace, Vets & Jobs</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Right Auth Card */}
        <View style={[styles.formPanel, isWide && styles.formPanelWide]}>
          <View style={styles.tabSwitch}>
            <Pressable
              onPress={() => switchMode('login')}
              style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchMode('register')}
              style={[styles.tabBtn, mode === 'register' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
                Create Account
              </Text>
            </Pressable>
          </View>

          <Text style={styles.formHeading}>
            {mode === 'login' ? 'Welcome back' : 'Join LinkedFarm'}
          </Text>
          <Text style={styles.formSub}>
            {mode === 'login'
              ? 'Sign in to open your farm dashboard.'
              : 'Choose your role to get started.'}
          </Text>

          <ErrorBanner message={error} />

          {mode === 'register' ? (
            <Input
              label="Full Name"
              icon="person-outline"
              placeholder="e.g. Abebe Kebede"
              autoComplete="name"
              value={fullName}
              onChangeText={setFullName}
            />
          ) : null}

          <Input
            label="Email"
            icon="mail-outline"
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
          />

          {mode === 'register' ? (
            <Input
              label="Phone Number"
              icon="call-outline"
              placeholder="+251 911 000 000"
              keyboardType="phone-pad"
              autoComplete="tel"
              value={phone}
              onChangeText={setPhone}
            />
          ) : null}

          <Input
            label="Password"
            icon="lock-closed-outline"
            placeholder="At least 6 characters"
            secureTextEntry
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={handleSubmit}
          />

          {mode === 'register' ? (
            <View style={{ marginBottom: 16 }}>
              <Text style={styles.roleLabel}>I am a:</Text>
              <View style={styles.roleGrid}>
                {ROLES.map((r) => {
                  const selected = role === r.id;
                  return (
                    <Pressable
                      key={r.id}
                      onPress={() => setRole(r.id)}
                      style={[styles.roleCard, selected && styles.roleCardSelected]}
                    >
                      <Ionicons
                        name={r.icon}
                        size={18}
                        color={selected ? colors.primary : colors.textSecondary}
                      />
                      <Text style={[styles.roleTitle, selected && styles.roleTitleSelected]}>
                        {r.label}
                      </Text>
                      <Text style={styles.roleDesc}>{r.desc}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <Button
            label={mode === 'login' ? 'Sign In' : 'Create Account'}
            size="lg"
            loading={submitting}
            onPress={handleSubmit}
            icon={mode === 'login' ? 'log-in-outline' : 'person-add-outline'}
          />

          <Pressable onPress={onBrowsePublic} style={styles.mobilePublicLink}>
            <Text style={styles.mobilePublicText}>
              Browse Marketplace, Vets, Jobs & Guides without signing in
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    padding: 16,
    minHeight: '100%' as any,
    justifyContent: 'center',
  },
  scrollWide: {
    padding: 32,
  },
  shell: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...elevatedShadow,
  },
  shellWide: {
    flexDirection: 'row',
    minHeight: 620,
  },
  hero: {
    backgroundColor: colors.sidebarBg,
    padding: 28,
    justifyContent: 'space-between',
    gap: 20,
  },
  heroWide: {
    flex: 1.12,
    padding: 38,
  },
  brandShowcase: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logoCard: {
    width: 78,
    height: 78,
    borderRadius: 18,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.35)',
    overflow: 'hidden',
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  brandTag: {
    color: '#86EFAC',
    fontSize: 13,
    fontWeight: '600',
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '800',
    lineHeight: 35,
  },
  heroDesc: {
    color: '#C7DBD0',
    fontSize: 14,
    lineHeight: 22,
  },
  featureGrid: {
    gap: 13,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(67, 160, 71, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  featureSub: {
    color: '#9BB9A7',
    fontSize: 12,
  },
  heroFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  publicBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primaryMid,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radii.md,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  publicBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  formPanel: {
    padding: 24,
    justifyContent: 'center',
  },
  formPanelWide: {
    flex: 1,
    padding: 40,
  },
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radii.md,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.sm,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  tabBtnActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  formHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  formSub: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 18,
  },
  roleLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 8,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleCard: {
    width: '48%',
    flexGrow: 1,
    padding: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    gap: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  roleCardSelected: {
    borderColor: colors.primaryMid,
    backgroundColor: colors.primarySoft,
  },
  roleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  roleTitleSelected: {
    color: colors.primary,
  },
  roleDesc: {
    fontSize: 11,
    color: colors.textMuted,
  },
  mobilePublicLink: {
    marginTop: 16,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  mobilePublicText: {
    fontSize: 12,
    color: colors.primaryMid,
    fontWeight: '600',
    textAlign: 'center',
  },
});
