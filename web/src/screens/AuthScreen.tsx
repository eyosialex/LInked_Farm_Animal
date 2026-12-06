import React, { useEffect, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button, ErrorBanner, Input, ModalSheet } from '../components/ui';
import { colors, elevatedShadow, radii } from '../theme/tokens';

const LOGO = require('../../assets/linkedfarm-logo.jpg');

const ROLES = [
  {
    id: 'farmer',
    label: 'Farmer',
    desc: 'Manage farms & animals',
    accent: '#15803D',
    softBg: '#F0FDF4',
    heroBg: '#0F2417',
  },
  {
    id: 'advisor',
    label: 'Vet / Advisor',
    desc: 'Offer farm visits',
    accent: '#0F766E',
    softBg: '#F0FDFA',
    heroBg: '#0F292E',
  },
  {
    id: 'seller',
    label: 'Seller',
    desc: 'Sell feed & supplies',
    accent: '#B45309',
    softBg: '#FFFBEB',
    heroBg: '#0F2417',
  },
  {
    id: 'worker',
    label: 'Farm Worker',
    desc: 'Find farm work',
    accent: '#6D28D9',
    softBg: '#F5F3FF',
    heroBg: '#0F2417',
  },
];

export function AuthScreen({
  initialMode = 'login',
  initialRole = 'farmer',
  onModeChange,
  onBackToLanding,
  initialExplorePrompt = false,
  onClearExplorePrompt,
}: {
  initialMode?: 'login' | 'register';
  initialRole?: string;
  onModeChange?: (mode: 'login' | 'register') => void;
  onBackToLanding?: () => void;
  initialExplorePrompt?: boolean;
  onClearExplorePrompt?: () => void;
}) {
  const { login, register, error, clearError } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [exploreModalOpen, setExploreModalOpen] = useState(initialExplorePrompt);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(initialRole);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  useEffect(() => {
    if (initialExplorePrompt) {
      setExploreModalOpen(true);
    }
  }, [initialExplorePrompt]);

  const closeExploreModal = () => {
    setExploreModalOpen(false);
    onClearExplorePrompt?.();
  };

  const handleChooseAuthFromModal = (nextMode: 'login' | 'register') => {
    closeExploreModal();
    clearError();
    setMode(nextMode);
    onModeChange?.(nextMode);
  };

  const switchMode = (next: 'login' | 'register') => {
    clearError();
    setMode(next);
    onModeChange?.(next);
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

  const activeRoleTheme =
    mode === 'register'
      ? ROLES.find((r) => r.id === role) || ROLES[0]
      : ROLES[0];

  return (
    <View style={styles.root}>
      {/* Consistent Top Bar matching LandingScreen */}
      <View style={styles.topNav}>
        <View style={styles.topNavInner}>
          <Pressable
            onPress={onBackToLanding}
            style={styles.navBrand}
          >
            <View style={styles.navLogoBox}>
              <Image source={LOGO} style={styles.navLogoImg} resizeMode="contain" />
            </View>
            <Text style={styles.navBrandTitle}>LinkedFarm</Text>
          </Pressable>

          <View style={styles.navActions}>
            {onBackToLanding ? (
              <Button
                label="← Back to Home"
                variant="ghost"
                size="sm"
                onPress={onBackToLanding}
              />
            ) : null}
            <Button
              label={mode === 'login' ? 'Create Account' : 'Sign In'}
              variant="secondary"
              size="sm"
              onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}
            />
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Matching White Header Band */}
        <View style={styles.headerBand}>
          <View style={styles.headerBandInner}>
            <Text style={[styles.headerKicker, { color: activeRoleTheme.accent }]}>
              {mode === 'login'
                ? 'MEMBER SIGN IN'
                : `JOIN AS ${activeRoleTheme.label.toUpperCase()}`}
            </Text>
            <Text style={styles.headerTitle}>
              {mode === 'login'
                ? 'Welcome back to LinkedFarm'
                : 'Create your LinkedFarm account'}
            </Text>
          </View>
        </View>

        {/* Centered Auth Card overlapping the Header Band */}
        <View style={styles.cardWrap}>
          <View style={styles.card}>
            <View style={[styles.cardAccentBar, { backgroundColor: activeRoleTheme.accent }]} />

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

            <ErrorBanner message={error} />

            {mode === 'register' ? (
              <Input
                label="Full Name"
                placeholder="e.g. Abebe Kebede"
                autoComplete="name"
                value={fullName}
                onChangeText={setFullName}
              />
            ) : null}

            <Input
              label="Email"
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
                placeholder="+251 911 000 000"
                keyboardType="phone-pad"
                autoComplete="tel"
                value={phone}
                onChangeText={setPhone}
              />
            ) : null}

            <Input
              label="Password"
              placeholder="At least 6 characters"
              secureTextEntry
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={handleSubmit}
            />

            {mode === 'register' ? (
              <View style={{ marginBottom: 18 }}>
                <Text style={styles.roleLabel}>I am a:</Text>
                <View style={styles.roleGrid}>
                  {ROLES.map((r) => {
                    const selected = role === r.id;
                    return (
                      <Pressable
                        key={r.id}
                        onPress={() => setRole(r.id)}
                        style={[
                          styles.roleCard,
                          selected && {
                            borderColor: r.accent,
                            backgroundColor: r.softBg,
                          },
                        ]}
                      >
                        <View style={[styles.roleAccentDot, { backgroundColor: r.accent }]} />
                        <Text
                          style={[
                            styles.roleTitle,
                            selected && { color: r.accent },
                          ]}
                        >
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
            />
          </View>
        </View>
      </ScrollView>

      <ModalSheet
        visible={exploreModalOpen}
        title="Sign Up or Sign In to Explore"
        subtitle="Account required to browse inside LinkedFarm"
        onClose={closeExploreModal}
        width={440}
      >
        <View style={styles.gateModalBody}>
          <Text style={styles.gateDesc}>
            Please create a free account or sign in to access the Marketplace, Vets, Jobs, AI Assistant, and Guides.
          </Text>
          <View style={styles.gateActions}>
            <Button
              label="Create Account"
              size="lg"
              onPress={() => handleChooseAuthFromModal('register')}
              style={{ flex: 1 }}
            />
            <Button
              label="Sign In"
              variant="secondary"
              size="lg"
              onPress={() => handleChooseAuthFromModal('login')}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </ModalSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topNav: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topNavInner: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  navBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  navLogoBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.primary,
    overflow: 'hidden',
    padding: 3,
  },
  navLogoImg: {
    width: '100%',
    height: '100%',
  },
  navBrandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  page: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  headerBand: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingTop: 32,
    paddingBottom: 74,
    paddingHorizontal: 20,
  },
  headerBandInner: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 6,
  },
  headerKicker: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 33,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 16,
    marginTop: -46,
  },
  card: {
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 26,
    overflow: 'hidden',
    ...elevatedShadow,
  },
  cardAccentBar: {
    height: 4,
    width: 44,
    borderRadius: 2,
    marginBottom: 16,
  },
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radii.pill,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.pill,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  tabBtnActive: {
    backgroundColor: colors.primaryMid,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  roleLabel: {
    fontSize: 12,
    fontWeight: '700',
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
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    gap: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  roleAccentDot: {
    width: 24,
    height: 3,
    borderRadius: 2,
    marginBottom: 2,
  },
  roleTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
  },
  roleDesc: {
    fontSize: 11,
    color: colors.textMuted,
  },
  gateModalBody: {
    gap: 16,
  },
  gateDesc: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  gateActions: {
    flexDirection: 'row',
    gap: 10,
  },
});
