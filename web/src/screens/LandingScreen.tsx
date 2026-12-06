import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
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
import { Button, ModalSheet } from '../components/ui';
import { colors, elevatedShadow, radii } from '../theme/tokens';

const LOGO = require('../../assets/linkedfarm-logo.jpg');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

type AudienceKey = 'farmer' | 'advisor';
type SectionKey = 'features' | 'roles' | 'workflow';

interface RoleFlashcard {
  key: AudienceKey;
  label: string;
  headline: string;
  purpose: string;
  bg: string;
  accent: string;
  cta: string;
  cards: { title: string; line: string }[];
}

const FEATURE_CARDS: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  purpose: string;
  tint: string;
  tintBg: string;
}[] = [
  {
    icon: 'paw-outline',
    title: 'Herd Tracking',
    purpose: 'Keep cattle, poultry, and goats organized in one simple list.',
    tint: '#1B5E20',
    tintBg: '#E8F5E9',
  },
  {
    icon: 'sparkles-outline',
    title: 'Ask AI Anytime',
    purpose: 'Get fast feeding and animal care tips day or night.',
    tint: '#15803D',
    tintBg: '#DCFCE7',
  },
  {
    icon: 'medkit-outline',
    title: 'Book a Vet',
    purpose: 'Find trusted animal advisors nearby and schedule farm visits.',
    tint: '#0F766E',
    tintBg: '#CCFBF1',
  },
  {
    icon: 'storefront-outline',
    title: 'Farm Shop',
    purpose: 'Order feed, vaccines, and farm tools straight from verified sellers.',
    tint: '#B45309',
    tintBg: '#FEF3C7',
  },
  {
    icon: 'book-outline',
    title: 'Care Guides',
    purpose: 'Read short guides matched to the exact animals you raise.',
    tint: '#1D4ED8',
    tintBg: '#DBEAFE',
  },
  {
    icon: 'briefcase-outline',
    title: 'Farm Jobs',
    purpose: 'Hire helping hands or find livestock work near your farm.',
    tint: '#6D28D9',
    tintBg: '#EDE9FE',
  },
];

const ROLE_CARDS: Record<AudienceKey, RoleFlashcard> = {
  farmer: {
    key: 'farmer',
    label: 'FOR FARMERS',
    headline: 'Keep your herd healthy and save time every day.',
    purpose: 'Everything you need to track animals, get fast help, and buy farm supplies.',
    bg: '#0F2417',
    accent: '#4ADE80',
    cta: 'Start as Farmer',
    cards: [
      { title: 'One Herd List', line: 'Log feed, vaccines, and health notes per animal.' },
      { title: 'Fast Help', line: 'Ask AI first, or book a local vet in seconds.' },
      { title: 'Your Choice', line: 'Approve when a vet can view your animal notes.' },
    ],
  },
  advisor: {
    key: 'advisor',
    label: 'FOR VETS & ADVISORS',
    headline: 'Serve more farms with a clean visit workspace.',
    purpose: 'Focus only on farm bookings, animal notes, and helpful care guides.',
    bg: '#0F292E',
    accent: '#2DD4BF',
    cta: 'Join as Vet / Advisor',
    cards: [
      { title: 'Visit Bookings', line: 'Accept farmer requests and track upcoming visits.' },
      { title: 'Prepare Ahead', line: 'Read farmer-approved animal notes before arriving.' },
      { title: 'Share Advice', line: 'Post short guides that reach farmers automatically.' },
    ],
  },
};

const WORKFLOW_CARDS = [
  {
    num: '01',
    title: 'Join Free',
    farmer: 'Sign up and add your farm and animals.',
    advisor: 'Sign up and add your vet specialty and area.',
  },
  {
    num: '02',
    title: 'Get Answers',
    farmer: 'Ask AI anytime or browse local vets.',
    advisor: 'Receive clear visit bookings from nearby farms.',
  },
  {
    num: '03',
    title: 'Share & Advise',
    farmer: 'Approve animal notes with one tap.',
    advisor: 'Review animal history and plan the right care.',
  },
  {
    num: '04',
    title: 'Grow Stronger',
    farmer: 'Order trusted feed and read care guides.',
    advisor: 'Publish guides and build long-term trust.',
  },
];

const LIVE_PULSES = [
  'Farmer adds a health check note',
  'AI shares quick feeding guidance',
  'Vet accepts a farm visit request',
  'Feed & medicine ordered in the shop',
];

export function LandingScreen({
  onGoToAuth,
  initialExplorePrompt = false,
  onClearExplorePrompt,
}: {
  onGoToAuth: (mode: 'login' | 'register', role?: string) => void;
  initialExplorePrompt?: boolean;
  onClearExplorePrompt?: () => void;
}) {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const isMedium = width >= 640;

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sectionOffsets = useRef<Record<SectionKey, number>>({
    features: 0,
    roles: 0,
    workflow: 0,
  });

  const [selectedRole, setSelectedRole] = useState<AudienceKey>('farmer');
  const [activeStep, setActiveStep] = useState(0);
  const [pulseIdx, setPulseIdx] = useState(0);
  const [exploreModalOpen, setExploreModalOpen] = useState(initialExplorePrompt);

  const heroFade = useRef(new Animated.Value(0)).current;
  const heroRise = useRef(new Animated.Value(18)).current;
  const hubPulse = useRef(new Animated.Value(0)).current;
  const roleFade = useRef(new Animated.Value(1)).current;
  const roleSlide = useRef(new Animated.Value(0)).current;
  const stepFade = useRef(new Animated.Value(1)).current;
  const stepProgress = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    if (initialExplorePrompt) setExploreModalOpen(true);
  }, [initialExplorePrompt]);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroFade, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(heroRise, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hubPulse, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(hubPulse, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [heroFade, heroRise, hubPulse]);

  useEffect(() => {
    const t1 = setInterval(() => setPulseIdx((i) => (i + 1) % LIVE_PULSES.length), 2500);
    const t2 = setInterval(() => setActiveStep((i) => (i + 1) % WORKFLOW_CARDS.length), 3800);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, []);

  useEffect(() => {
    stepFade.setValue(0.35);
    Animated.parallel([
      Animated.timing(stepFade, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(stepProgress, {
        toValue: (activeStep + 1) / WORKFLOW_CARDS.length,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [activeStep, stepFade, stepProgress]);

  const switchAudience = (next: AudienceKey) => {
    if (next === selectedRole) return;
    setSelectedRole(next);
    roleFade.setValue(0.25);
    roleSlide.setValue(10);
    Animated.parallel([
      Animated.timing(roleFade, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(roleSlide, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  const scrollTo = (key: SectionKey) => {
    scrollRef.current?.scrollTo({ y: Math.max(0, sectionOffsets.current[key] - 72), animated: true });
  };

  const closeExploreModal = () => {
    setExploreModalOpen(false);
    onClearExplorePrompt?.();
  };

  const hubScale = hubPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] });
  const ringScale = hubPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.24] });
  const ringOpacity = hubPulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.08] });
  const barWidth = stepProgress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  const roleData = ROLE_CARDS[selectedRole];
  const stepData = WORKFLOW_CARDS[activeStep];

  return (
    <View style={styles.root}>
      {/* Top Bar */}
      <View style={styles.topNav}>
        <View style={styles.topNavInner}>
          <Pressable
            onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
            style={styles.navBrand}
          >
            <View style={styles.navLogoBox}>
              <Image source={LOGO} style={styles.navLogoImg} resizeMode="contain" />
            </View>
            <Text style={styles.navBrandTitle}>LinkedFarm</Text>
          </Pressable>

          {isWide ? (
            <View style={styles.navLinks}>
              <Pressable onPress={() => scrollTo('features')} style={styles.navLinkBtn}>
                <Text style={styles.navLinkText}>Features</Text>
              </Pressable>
              <Pressable onPress={() => scrollTo('roles')} style={styles.navLinkBtn}>
                <Text style={styles.navLinkText}>Farmers & Vets</Text>
              </Pressable>
              <Pressable onPress={() => scrollTo('workflow')} style={styles.navLinkBtn}>
                <Text style={styles.navLinkText}>How It Works</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.navActions}>
            <Button label="Sign In" variant="ghost" size="sm" onPress={() => onGoToAuth('login')} />
            <Button label="Get Started" size="sm" onPress={() => onGoToAuth('register', 'farmer')} />
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO */}
        <View style={styles.heroBand}>
          <Animated.View
            style={[
              styles.container,
              isWide && styles.heroRow,
              { opacity: heroFade, transform: [{ translateY: heroRise }] },
            ]}
          >
            <View style={[styles.heroCopy, isWide && { flex: 1.08 }]}>
              <Text style={styles.heroKicker}>SMART FARM & LIVESTOCK CARE</Text>
              <Text style={styles.heroTitle}>
                Care for your animals. Connect with trusted vets.
              </Text>
              <Text style={styles.heroSubtitle}>
                One simple app for farmers to track herds, ask AI, and buy supplies — and for vets to manage farm visits.
              </Text>

              <View style={styles.heroCtas}>
                <Button
                  label="Join as Farmer"
                  size="lg"
                  onPress={() => onGoToAuth('register', 'farmer')}
                />
                <Pressable
                  onPress={() => onGoToAuth('register', 'advisor')}
                  style={styles.heroSecondaryBtn}
                >
                  <Text style={styles.heroSecondaryText}>Join as Vet / Advisor</Text>
                </Pressable>
              </View>

              <Pressable onPress={() => setExploreModalOpen(true)} style={styles.exploreLink}>
                <Text style={styles.exploreLinkText}>Explore Marketplace, Vets & Jobs →</Text>
              </Pressable>
            </View>

            {/* Right Animated Flashcard Hub */}
            <View style={[styles.heroCardWrap, isWide && { flex: 0.92 }]}>
              <View style={styles.hubCard}>
                <View style={styles.hubStage}>
                  <Animated.View
                    style={[
                      styles.hubRing,
                      { opacity: ringOpacity, transform: [{ scale: ringScale }] },
                    ]}
                  />
                  <Animated.View style={[styles.hubLogoFrame, { transform: [{ scale: hubScale }] }]}>
                    <Image source={LOGO} style={styles.navLogoImg} resizeMode="contain" />
                  </Animated.View>
                </View>

                <View style={styles.miniFlashRow}>
                  <Pressable
                    onPress={() => {
                      switchAudience('farmer');
                      scrollTo('roles');
                    }}
                    style={[styles.miniFlash, styles.miniFlashFarmer]}
                  >
                    <Text style={styles.miniFlashTitle}>For Farmers</Text>
                    <Text style={styles.miniFlashSub}>Herd, AI help & shop</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      switchAudience('advisor');
                      scrollTo('roles');
                    }}
                    style={[styles.miniFlash, styles.miniFlashAdvisor]}
                  >
                    <Text style={styles.miniFlashTitle}>For Vets</Text>
                    <Text style={styles.miniFlashSub}>Visits, notes & guides</Text>
                  </Pressable>
                </View>

                <View style={styles.pulseStrip}>
                  <View style={styles.pulseDot} />
                  <Text style={styles.pulseText}>{LIVE_PULSES[pulseIdx]}</Text>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* FLASHCARD FEATURE OVERVIEW */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.features = e.nativeEvent.layout.y;
          }}
          style={styles.sectionBand}
        >
          <View style={styles.container}>
            <View style={styles.sectionIntro}>
              <Text style={styles.sectionKicker}>WHAT YOU CAN DO</Text>
              <Text style={styles.sectionHeading}>Built for everyday farm work</Text>
            </View>

            <View style={styles.flashGrid}>
              {FEATURE_CARDS.map((card) => (
                <View
                  key={card.title}
                  style={[
                    styles.flashCard,
                    isWide ? { width: '31.8%' } : isMedium ? { width: '48.4%' } : { width: '100%' },
                  ]}
                >
                  <View style={[styles.flashIcon, { backgroundColor: card.tintBg }]}>
                    <Ionicons name={card.icon} size={20} color={card.tint} />
                  </View>
                  <Text style={styles.flashTitle}>{card.title}</Text>
                  <Text style={styles.flashPurpose}>{card.purpose}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* FARMER vs VET / ADVISOR FLASHCARDS */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.roles = e.nativeEvent.layout.y;
          }}
          style={[styles.sectionBand, styles.sectionTint]}
        >
          <View style={styles.container}>
            <View style={styles.sectionIntro}>
              <Text style={styles.sectionKicker}>TAILORED BY ROLE</Text>
              <Text style={styles.sectionHeading}>Different tools for Farmers and Vets</Text>
              <Text style={styles.sectionLead}>
                Tap a role below to see how your experience changes.
              </Text>
            </View>

            <View style={styles.roleTabs}>
              <Pressable
                onPress={() => switchAudience('farmer')}
                style={[styles.roleTab, selectedRole === 'farmer' && styles.roleTabFarmer]}
              >
                <Text
                  style={[
                    styles.roleTabText,
                    selectedRole === 'farmer' && styles.roleTabTextActive,
                  ]}
                >
                  Farmer
                </Text>
              </Pressable>

              <Pressable
                onPress={() => switchAudience('advisor')}
                style={[styles.roleTab, selectedRole === 'advisor' && styles.roleTabAdvisor]}
              >
                <Text
                  style={[
                    styles.roleTabText,
                    selectedRole === 'advisor' && styles.roleTabTextActive,
                  ]}
                >
                  Vet / Advisor
                </Text>
              </Pressable>
            </View>

            <Animated.View
              style={[
                styles.roleCardStage,
                {
                  backgroundColor: roleData.bg,
                  opacity: roleFade,
                  transform: [{ translateY: roleSlide }],
                },
              ]}
            >
              <View style={styles.roleHeaderRow}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={[styles.roleBadge, { color: roleData.accent }]}>
                    {roleData.label}
                  </Text>
                  <Text style={styles.roleHeadline}>{roleData.headline}</Text>
                  <Text style={styles.rolePurpose}>{roleData.purpose}</Text>
                </View>
                <Button
                  label={roleData.cta}
                  size="lg"
                  onPress={() => onGoToAuth('register', roleData.key)}
                />
              </View>

              <View style={[styles.roleMiniGrid, isMedium && styles.roleMiniGridRow]}>
                {roleData.cards.map((item) => (
                  <View key={item.title} style={styles.roleMiniCard}>
                    <Text style={[styles.roleMiniTitle, { color: roleData.accent }]}>
                      {item.title}
                    </Text>
                    <Text style={styles.roleMiniLine}>{item.line}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          </View>
        </View>

        {/* ANIMATED 4-STEP PURPOSE WALKTHROUGH */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.workflow = e.nativeEvent.layout.y;
          }}
          style={styles.sectionBand}
        >
          <View style={styles.container}>
            <View style={styles.sectionIntro}>
              <Text style={styles.sectionKicker}>HOW IT WORKS</Text>
              <Text style={styles.sectionHeading}>Simple from day one</Text>
            </View>

            <View style={styles.stepRow}>
              {WORKFLOW_CARDS.map((st, idx) => {
                const active = idx === activeStep;
                return (
                  <Pressable
                    key={st.num}
                    onPress={() => setActiveStep(idx)}
                    style={[styles.stepChip, active && styles.stepChipActive]}
                  >
                    <Text style={[styles.stepNum, active && styles.stepNumActive]}>{st.num}</Text>
                    <Text style={[styles.stepChipTitle, active && styles.stepChipTitleActive]}>
                      {st.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressFill, { width: barWidth }]} />
            </View>

            <Animated.View style={[styles.stepFlashSplit, isMedium && styles.stepFlashSplitRow, { opacity: stepFade }]}>
              <View style={styles.stepPaneFarmer}>
                <Text style={[styles.stepPaneTag, { color: '#15803D' }]}>FARMER</Text>
                <Text style={styles.stepPaneText}>{stepData.farmer}</Text>
              </View>
              <View style={styles.stepPaneAdvisor}>
                <Text style={[styles.stepPaneTag, { color: '#0F766E' }]}>VET / ADVISOR</Text>
                <Text style={styles.stepPaneText}>{stepData.advisor}</Text>
              </View>
            </Animated.View>

            <View style={[styles.extraRolesRow, isMedium && styles.extraRolesRowWide]}>
              <Text style={styles.extraRolesText}>
                Selling farm supplies or looking for farm work?
              </Text>
              <View style={styles.extraRolesBtns}>
                <Button
                  label="Join as Seller"
                  variant="secondary"
                  size="sm"
                  onPress={() => onGoToAuth('register', 'seller')}
                />
                <Button
                  label="Join as Worker"
                  variant="secondary"
                  size="sm"
                  onPress={() => onGoToAuth('register', 'worker')}
                />
              </View>
            </View>
          </View>
        </View>

        {/* FOOTER CTA */}
        <View style={styles.footerBand}>
          <View style={[styles.container, isWide && styles.footerRow]}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={styles.footerTitle}>Ready to get started?</Text>
              <Text style={styles.footerSub}>
                Create a free account or sign in to open LinkedFarm.
              </Text>
            </View>
            <View style={styles.footerBtns}>
              <Button
                label="Create Account"
                size="lg"
                onPress={() => onGoToAuth('register', 'farmer')}
              />
              <Pressable onPress={() => onGoToAuth('login')} style={styles.footerSignBtn}>
                <Text style={styles.footerSignText}>Sign In</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sign Up / Sign In Gate Modal for Explore */}
      <ModalSheet
        visible={exploreModalOpen}
        title="Sign Up or Sign In to Explore"
        subtitle="Account required to browse inside LinkedFarm"
        onClose={closeExploreModal}
        width={440}
      >
        <View style={styles.gateBody}>
          <Text style={styles.gateText}>
            Please create a free account or sign in first to view the Marketplace, Vets, Jobs, AI Assistant, and Guides.
          </Text>
          <View style={styles.gateActions}>
            <Button
              label="Create Account"
              size="lg"
              onPress={() => {
                closeExploreModal();
                onGoToAuth('register');
              }}
              style={{ flex: 1 }}
            />
            <Button
              label="Sign In"
              variant="secondary"
              size="lg"
              onPress={() => {
                closeExploreModal();
                onGoToAuth('login');
              }}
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
    borderColor: '#1B5E20',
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
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navLinkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  navLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  heroBand: {
    backgroundColor: colors.sidebarBg,
    paddingVertical: 46,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 32,
  },
  heroCopy: {
    gap: 16,
  },
  heroKicker: {
    color: '#86EFAC',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    color: '#C7DBD0',
    fontSize: 15,
    lineHeight: 23,
  },
  heroCtas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  heroSecondaryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.45)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  heroSecondaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  exploreLink: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  exploreLinkText: {
    color: '#A7F3D0',
    fontSize: 13,
    fontWeight: '600',
  },
  heroCardWrap: {
    marginTop: 24,
  },
  hubCard: {
    backgroundColor: '#143321',
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.25)',
    borderRadius: radii.xl,
    padding: 22,
    gap: 16,
    ...elevatedShadow,
  },
  hubStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  hubRing: {
    position: 'absolute',
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2,
    borderColor: '#4ADE80',
  },
  hubLogoFrame: {
    width: 82,
    height: 82,
    borderRadius: 22,
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#86EFAC',
    padding: 7,
  },
  miniFlashRow: {
    flexDirection: 'row',
    gap: 10,
  },
  miniFlash: {
    flex: 1,
    borderRadius: radii.md,
    padding: 14,
    borderWidth: 1,
    gap: 3,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  miniFlashFarmer: {
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderColor: 'rgba(134, 239, 172, 0.35)',
  },
  miniFlashAdvisor: {
    backgroundColor: 'rgba(20, 184, 166, 0.14)',
    borderColor: 'rgba(94, 234, 212, 0.35)',
  },
  miniFlashTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  miniFlashSub: {
    color: '#C7DBD0',
    fontSize: 12,
  },
  pulseStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
  },
  pulseText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  sectionBand: {
    paddingVertical: 48,
  },
  sectionTint: {
    backgroundColor: '#EDF4EF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  sectionIntro: {
    gap: 6,
    marginBottom: 22,
  },
  sectionKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
  },
  sectionHeading: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  sectionLead: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  flashGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    justifyContent: 'space-between',
  },
  flashCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 8,
  },
  flashIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  flashPurpose: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  roleTabs: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  roleTab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  roleTabFarmer: {
    backgroundColor: '#15803D',
    borderColor: '#15803D',
  },
  roleTabAdvisor: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  roleTabText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  roleTabTextActive: {
    color: '#FFFFFF',
  },
  roleCardStage: {
    borderRadius: radii.xl,
    padding: 26,
    gap: 20,
    ...elevatedShadow,
  },
  roleHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  roleBadge: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  roleHeadline: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    lineHeight: 30,
  },
  rolePurpose: {
    color: '#C7DBD0',
    fontSize: 14,
  },
  roleMiniGrid: {
    gap: 12,
  },
  roleMiniGridRow: {
    flexDirection: 'row',
  },
  roleMiniCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 16,
    gap: 6,
  },
  roleMiniTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  roleMiniLine: {
    color: '#E2EFE7',
    fontSize: 13,
    lineHeight: 19,
  },
  stepRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  stepChip: {
    flex: 1,
    minWidth: 135,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  stepChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryMid,
  },
  stepNum: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
  },
  stepNumActive: {
    color: colors.primary,
  },
  stepChipTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  stepChipTitleActive: {
    color: colors.primary,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DCE6DF',
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primaryMid,
    borderRadius: 3,
  },
  stepFlashSplit: {
    gap: 12,
  },
  stepFlashSplitRow: {
    flexDirection: 'row',
  },
  stepPaneFarmer: {
    flex: 1,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: radii.lg,
    padding: 18,
    gap: 6,
  },
  stepPaneAdvisor: {
    flex: 1,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: radii.lg,
    padding: 18,
    gap: 6,
  },
  stepPaneTag: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  stepPaneText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 22,
  },
  extraRolesRow: {
    marginTop: 18,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  extraRolesRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  extraRolesText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  extraRolesBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  footerBand: {
    backgroundColor: colors.sidebarBg,
    paddingVertical: 36,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  footerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  footerSub: {
    color: '#B5CEBF',
    fontSize: 14,
  },
  footerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  footerSignBtn: {
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  footerSignText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  gateBody: {
    gap: 16,
  },
  gateText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  gateActions: {
    flexDirection: 'row',
    gap: 10,
  },
});
