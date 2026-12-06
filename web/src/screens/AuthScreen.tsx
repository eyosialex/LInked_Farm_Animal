import React, { useEffect, useState } from 'react';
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
import { Button, ErrorBanner, Input, ModalSheet } from '../components/ui';
import { colors, elevatedShadow, radii } from '../theme/tokens';

const LOGO = require('../../assets/linkedfarm-logo.jpg');

const ROLES = [
  { id: 'farmer', label: 'Farmer', icon: 'leaf-outline' as const, desc: 'Manage farms & animals' },
  { id: 'advisor', label: 'Vet / Advisor', icon: 'medkit-outline' as const, desc: 'Offer farm visits' },
  { id: 'seller', label: 'Seller', icon: 'storefront-outline' as const, desc: 'Sell feed & supplies' },
  { id: 'worker', label: 'Farm Worker', icon: 'hammer-outline' as const, desc: 'Find farm work' },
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
  const { width } = useWindowDimensions();
  const isWide = width >= 640;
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

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.scrollContent, isWide && styles.scrollWide]}
    >
      <View style={styles.container}>
        {onBackToLanding ? (
          <Pressable onPress={onBackToLanding} style={styles.backToLandingBtn}>
            <Ionicons name="arrow-back" size={16} color={colors.primary} />
            <Text style={styles.backToLandingText}>Back to Home</Text>
          </Pressable>
        ) : null}

        <View style={styles.card}>
          {/* Compact Brand Header */}
          <View style={styles.brandHeader}>
            <View style={styles.logoCard}>
              <Image source={LOGO} style={styles.logoImage} resizeMode="contain" />
            </View>
            <View>
              <Text style={styles.brandName}>LinkedFarm</Text>
              <Text style={styles.brandTag}>Smart Farm & Livestock Care</Text>
            </View>
          </View>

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
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </Text>
          <Text style={styles.formSub}>
            {mode === 'login'
              ? 'Sign in to continue to LinkedFarm.'
              : 'Pick your role to get started.'}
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
          />
        </View>
      </View>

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
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 12,
  },
  backToLandingBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  backToLandingText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  card: {
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 28,
    ...elevatedShadow,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  logoCard: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#1B5E20',
    overflow: 'hidden',
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandName: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  brandTag: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radii.md,
    marginBottom: 20,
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
