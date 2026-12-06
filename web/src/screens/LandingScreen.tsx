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

interface RoleShowcase {
  key: AudienceKey;
  badge: string;
  title: string;
  subtitle: string;
  accent: string;
  accentBg: string;
  accentSoft: string;
  ctaLabel: string;
  highlights: { icon: keyof typeof Ionicons.glyphMap; title: string; desc: string }[];
  steps: { step: string; title: string; detail: string }[];
  previewTitle: string;
  previewMetrics: { label: string; value: string }[];
}

const FEATURES: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc: string;
  tag: string;
  tone: string;
  toneBg: string;
}[] = [
  {
    icon: 'sparkles-outline',
    title: 'AI Farm Assistant',
    desc: 'Ask instant livestock health, symptom, feeding, and shelter questions tailored to your exact animal records.',
    tag: '24/7 Smart Guidance',
    tone: '#15803D',
    toneBg: '#DCFCE7',
  },
  {
    icon: 'medkit-outline',
    title: 'Vets & Advisors',
    desc: 'Discover verified veterinarians, schedule farm visits, and share animal health history securely with your consent.',
    tag: 'Verified Specialists',
    tone: '#0F766E',
    toneBg: '#CCFBF1',
  },
  {
    icon: 'paw-outline',
    title: 'Farm & Herd Tracking',
    desc: 'Organize multiple farms and log every animal’s vaccinations, weight, feeding routines, and breeding milestones.',
    tag: 'Digital Herd Log',
    tone: '#1B5E20',
    toneBg: '#E8F5E9',
  },
  {
    icon: 'storefront-outline',
    title: 'Agritech Marketplace',
    desc: 'Browse trusted feed, supplements, veterinary supplies, and farm tools with transparent cart and order tracking.',
    tag: 'Direct Supplies',
    tone: '#B45309',
    toneBg: '#FEF3C7',
  },
  {
    icon: 'newspaper-outline',
    title: 'Targeted Care Guides',
    desc: 'Advisors publish species-specific practical guides that reach farmers raising those exact animals automatically.',
    tag: 'Smart Alerts',
    tone: '#1D4ED8',
    toneBg: '#DBEAFE',
  },
  {
    icon: 'briefcase-outline',
    title: 'Farm Jobs & Crew',
    desc: 'Post seasonal or permanent farm roles, review applicants, or find trusted livestock and field work nearby.',
    tag: 'Trusted Hiring',
    tone: '#7C3AED',
    toneBg: '#EDE9FE',
  },
];

const ROLE_SHOWCASES: Record<AudienceKey, RoleShowcase> = {
  farmer: {
    key: 'farmer',
    badge: 'FOR FARMERS & HERD OWNERS',
    title: 'Complete visibility and fast support for every animal you raise',
    subtitle:
      'Manage farms, track feeding & vaccinations, ask the AI Assistant at any hour, book trusted vets, and order supplies in one unified workspace.',
    accent: '#15803D',
    accentBg: '#0F2417',
    accentSoft: '#DCFCE7',
    ctaLabel: 'Get Started as Farmer',
    highlights: [
      {
        icon: 'business-outline',
        title: 'Multi-Farm & Species Profiles',
        desc: 'Keep cattle, poultry, goats, sheep, and dairy records organized in one place.',
      },
      {
        icon: 'shield-checkmark-outline',
        title: 'Controlled Vet Record Sharing',
        desc: 'Approve or revoke an advisor’s access to specific animal records with one tap.',
      },
      {
        icon: 'cart-outline',
        title: 'Fast Supplies & Feeding Guides',
        desc: 'Order verified feed and receive care articles matched to your animals.',
      },
    ],
    steps: [
      { step: '01', title: 'Add Farms & Herd', detail: 'Register species, breeds, ages, and current health status.' },
      { step: '02', title: 'Ask AI Anytime', detail: 'Get quick feeding and early warning tips when symptoms appear.' },
      { step: '03', title: 'Book & Approve Vet', detail: 'Schedule a specialist visit and grant temporary record access.' },
      { step: '04', title: 'Track Recovery & Supplies', detail: 'Follow recommendations, order inputs, and monitor herd trends.' },
    ],
    previewTitle: 'Farmer Workspace',
    previewMetrics: [
      { label: 'Herd Health', value: 'Live Watch' },
      { label: 'AI Response', value: 'Instant' },
      { label: 'Vet Access', value: 'Owner Controlled' },
    ],
  },
  advisor: {
    key: 'advisor',
    badge: 'FOR VETS & LIVESTOCK ADVISORS',
    title: 'A focused specialist portal built to serve more farms efficiently',
    subtitle:
      'Skip clutter and focus strictly on client visits, pre-visit animal histories, publishing practical care guides, and finding specialist farm work.',
    accent: '#0F766E',
    accentBg: '#0F292E',
    accentSoft: '#CCFBF1',
    ctaLabel: 'Join as Vet / Advisor',
    highlights: [
      {
        icon: 'calendar-outline',
        title: 'Streamlined Visit Pipeline',
        desc: 'Review incoming booking requests, confirm visit times, and log clear clinical notes.',
      },
      {
        icon: 'document-text-outline',
        title: 'Pre-Visit Animal Context',
        desc: 'Request farmer permission to inspect species, age, and prior logs before you arrive.',
      },
      {
        icon: 'megaphone-outline',
        title: 'Publish Guides to Matching Farms',
        desc: 'Write practical health or nutrition articles that automatically alert farmers with matching livestock.',
      },
    ],
    steps: [
      { step: '01', title: 'Verify Specialty', detail: 'Showcase your veterinary credentials, coverage area, and rates.' },
      { step: '02', title: 'Accept Farm Bookings', detail: 'Manage pending, confirmed, and completed farm visits easily.' },
      { step: '03', title: 'Review Shared Herd Logs', detail: 'Examine farmer-approved animal status before traveling out.' },
      { step: '04', title: 'Educate & Expand Reach', detail: 'Publish field guides that notify farmers raising your target species.' },
    ],
    previewTitle: 'Advisor Portal',
    previewMetrics: [
      { label: 'Workspace', value: 'Visit Focused' },
      { label: 'Article Reach', value: 'Auto-Matched' },
      { label: 'History Access', value: 'Consent Based' },
    ],
  },
};

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Create Your Role Account',
    icon: 'person-add-outline' as const,
    farmerText: 'Farmers register their farm, species, and herd counts in minutes.',
    advisorText: 'Vets & Advisors set up their specialty profile, location, and availability.',
  },
  {
    num: '02',
    title: 'Monitor & Ask AI First',
    icon: 'sparkles-outline' as const,
    farmerText: 'Log daily feed or health changes and ask the AI Farm Assistant for immediate guidance.',
    advisorText: 'Receive cleaner, better-documented visit requests from informed farm owners.',
  },
  {
    num: '03',
    title: 'Connect & Share Safely',
    icon: 'swap-horizontal-outline' as const,
    farmerText: 'Book a verified vet and tap Approve when they request to view an animal’s file.',
    advisorText: 'Inspect approved animal records right away and arrive ready with the right plan.',
  },
  {
    num: '04',
    title: 'Act with Supplies & Guides',
    icon: 'checkmark-done-circle-outline' as const,
    farmerText: 'Order feed or medicine in the Marketplace and read vet guides matched to your herd.',
    advisorText: 'Publish follow-up guides that reach every farmer raising that species.',
  },
];

const HERO_TICKER = [
  { icon: 'paw-outline' as const, text: 'Farmer logs herd health update', role: 'Farmer' },
  { icon: 'sparkles-outline' as const, text: 'AI Assistant shares feeding & care guidance', role: 'AI Care' },
  { icon: 'medkit-outline' as const, text: 'Vet reviews approved animal history', role: 'Advisor' },
  { icon: 'storefront-outline' as const, text: 'Recommended supplies ordered in Marketplace', role: 'Shop' },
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
  const isWide = width >= 940;
  const isMedium = width >= 680;

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sectionOffsets = useRef<Record<SectionKey, number>>({
    features: 0,
    roles: 0,
    workflow: 0,
  });

  const [selectedRole, setSelectedRole] = useState<AudienceKey>('farmer');
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(0);
  const [heroTickerIdx, setHeroTickerIdx] = useState(0);
  const [exploreModalOpen, setExploreModalOpen] = useState(initialExplorePrompt);

  // Animations
  const heroFade = useRef(new Animated.Value(0)).current;
  const heroRise = useRef(new Animated.Value(22)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const rolePanelFade = useRef(new Animated.Value(1)).current;
  const rolePanelSlide = useRef(new Animated.Value(0)).current;
  const stepFade = useRef(new Animated.Value(1)).current;
  const stepProgress = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    if (initialExplorePrompt) {
      setExploreModalOpen(true);
    }
  }, [initialExplorePrompt]);

  // Entrance + continuous ecosystem pulse
  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroFade, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(heroRise, {
        toValue: 0,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [heroFade, heroRise, pulseAnim]);

  // Live ticker + auto-advancing workflow explainer
  useEffect(() => {
    const tickerTimer = setInterval(() => {
      setHeroTickerIdx((prev) => (prev + 1) % HERO_TICKER.length);
    }, 2600);
    const workflowTimer = setInterval(() => {
      setActiveWorkflowStep((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 4200);
    return () => {
      clearInterval(tickerTimer);
      clearInterval(workflowTimer);
    };
  }, []);

  // Animate workflow progress & card transition
  useEffect(() => {
    stepFade.setValue(0.35);
    Animated.parallel([
      Animated.timing(stepFade, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.ease),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(stepProgress, {
        toValue: (activeWorkflowStep + 1) / WORKFLOW_STEPS.length,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [activeWorkflowStep, stepFade, stepProgress]);

  const handleSelectRole = (next: AudienceKey) => {
    if (next === selectedRole) return;
    setSelectedRole(next);
    rolePanelFade.setValue(0.2);
    rolePanelSlide.setValue(12);
    Animated.parallel([
      Animated.timing(rolePanelFade, {
        toValue: 1,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(rolePanelSlide, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  const scrollToSection = (key: SectionKey) => {
    const y = sectionOffsets.current[key] ?? 0;
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 76), animated: true });
  };

  const closeExploreModal = () => {
    setExploreModalOpen(false);
    onClearExplorePrompt?.();
  };

  const handleExploreGateChoice = (mode: 'login' | 'register') => {
    closeExploreModal();
    onGoToAuth(mode);
  };

  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.08],
  });
  const ringScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.24],
  });
  const ringOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.42, 0.08],
  });
  const progressWidth = stepProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const currentRole = ROLE_SHOWCASES[selectedRole];
  const currentStep = WORKFLOW_STEPS[activeWorkflowStep];
  const ticker = HERO_TICKER[heroTickerIdx];

  return (
    <View style={styles.root}>
      {/* Sticky Top Header */}
      <View style={styles.topNav}>
        <View style={styles.topNavInner}>
          <Pressable
            onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
            style={styles.navBrand}
          >
            <View style={styles.navLogoBox}>
              <Image source={LOGO} style={styles.navLogoImg} resizeMode="contain" />
            </View>
            <View>
              <Text style={styles.navBrandTitle}>LinkedFarm</Text>
              {isMedium ? (
                <Text style={styles.navBrandSub}>Connected Livestock Platform</Text>
              ) : null}
            </View>
          </Pressable>

          {isWide ? (
            <View style={styles.navLinks}>
              <Pressable onPress={() => scrollToSection('features')} style={styles.navLinkBtn}>
                <Text style={styles.navLinkText}>Features</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  handleSelectRole('farmer');
                  scrollToSection('roles');
                }}
                style={styles.navLinkBtn}
              >
                <Text style={styles.navLinkText}>For Farmers</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  handleSelectRole('advisor');
                  scrollToSection('roles');
                }}
                style={styles.navLinkBtn}
              >
                <Text style={styles.navLinkText}>For Vets & Advisors</Text>
              </Pressable>
              <Pressable onPress={() => scrollToSection('workflow')} style={styles.navLinkBtn}>
                <Text style={styles.navLinkText}>How It Works</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.navActions}>
            <Button
              label="Sign In"
              variant="ghost"
              size="sm"
              onPress={() => onGoToAuth('login')}
            />
            <Button
              label="Get Started"
              size="sm"
              onPress={() => onGoToAuth('register', 'farmer')}
              icon="arrow-forward-outline"
            />
          </View>
        </View>
      </View>

      {/* Scrollable Multi-Section Landing Page */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* SECTION 1: HERO */}
        <View style={styles.heroBand}>
          <Animated.View
            style={[
              styles.container,
              isWide && styles.heroRow,
              { opacity: heroFade, transform: [{ translateY: heroRise }] },
            ]}
          >
            {/* Left Copy */}
            <View style={[styles.heroCopy, isWide && { flex: 1.1 }]}>
              <View style={styles.heroPill}>
                <Ionicons name="sparkles" size={14} color="#86EFAC" />
                <Text style={styles.heroPillText}>
                  Built Separately for Farmers & Veterinary Advisors
                </Text>
              </View>

              <Text style={styles.heroTitle}>
                Smart livestock care, trusted vet visits, and farm supplies — connected.
              </Text>
              <Text style={styles.heroSubtitle}>
                LinkedFarm gives farmers an all-in-one digital herd companion and gives veterinarians & advisors a dedicated client portal to diagnose, advise, and educate rural farms.
              </Text>

              <View style={styles.heroCtas}>
                <Button
                  label="I’m a Farmer — Start Free"
                  size="lg"
                  icon="leaf-outline"
                  onPress={() => onGoToAuth('register', 'farmer')}
                />
                <Pressable
                  onPress={() => onGoToAuth('register', 'advisor')}
                  style={styles.heroSecondaryBtn}
                >
                  <Ionicons name="medkit-outline" size={18} color="#86EFAC" />
                  <Text style={styles.heroSecondaryBtnText}>I’m a Vet / Advisor</Text>
                </Pressable>
              </View>

              <View style={styles.heroSubLinks}>
                <Pressable onPress={() => setExploreModalOpen(true)} style={styles.exploreLinkBtn}>
                  <Ionicons name="compass-outline" size={16} color="#A7F3D0" />
                  <Text style={styles.exploreLinkText}>
                    Explore Marketplace, Vets & Jobs
                  </Text>
                  <Ionicons name="lock-closed-outline" size={13} color="#A7F3D0" />
                </Pressable>
              </View>
            </View>

            {/* Right Animated Connected Ecosystem Card */}
            <View style={[styles.heroVisualWrap, isWide && { flex: 0.95 }]}>
              <View style={styles.ecosystemCard}>
                <View style={styles.ecosystemHeader}>
                  <Text style={styles.ecosystemEyebrow}>LIVE CONNECTED WORKFLOW</Text>
                  <View style={styles.liveDotRow}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveLabel}>Real-Time Sync</Text>
                  </View>
                </View>

                {/* Animated Hub + Nodes */}
                <View style={styles.hubStage}>
                  <Animated.View
                    style={[
                      styles.hubPulseRing,
                      {
                        opacity: ringOpacity,
                        transform: [{ scale: ringScale }],
                      },
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.hubCore,
                      {
                        transform: [{ scale: pulseScale }],
                      },
                    ]}
                  >
                    <Image source={LOGO} style={styles.hubLogoImg} resizeMode="contain" />
                  </Animated.View>

                  <View style={styles.orbitRow}>
                    <Pressable
                      onPress={() => {
                        handleSelectRole('farmer');
                        scrollToSection('roles');
                      }}
                      style={[styles.orbitNode, styles.orbitNodeFarmer]}
                    >
                      <Ionicons name="leaf-outline" size={16} color="#86EFAC" />
                      <Text style={styles.orbitNodeTitle}>Farmer Portal</Text>
                      <Text style={styles.orbitNodeSub}>Farms, Animals, Shop</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        handleSelectRole('advisor');
                        scrollToSection('roles');
                      }}
                      style={[styles.orbitNode, styles.orbitNodeAdvisor]}
                    >
                      <Ionicons name="medkit-outline" size={16} color="#5EEAD4" />
                      <Text style={styles.orbitNodeTitle}>Advisor Portal</Text>
                      <Text style={styles.orbitNodeSub}>Visits, Records, Articles</Text>
                    </Pressable>
                  </View>
                </View>

                {/* Live Animated Activity Bar */}
                <View style={styles.tickerBox}>
                  <View style={styles.tickerBadge}>
                    <Ionicons name={ticker.icon} size={15} color="#0F2417" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tickerRole}>{ticker.role}</Text>
                    <Text style={styles.tickerText}>{ticker.text}</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={14} color="#86EFAC" />
                </View>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* SECTION 2: FEATURE OVERVIEW */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.features = e.nativeEvent.layout.y;
          }}
          style={styles.sectionBand}
        >
          <View style={styles.container}>
            <View style={styles.sectionIntro}>
              <Text style={styles.sectionKicker}>PLATFORM OVERVIEW</Text>
              <Text style={styles.sectionHeading}>
                Everything built into one connected agritech app
              </Text>
              <Text style={styles.sectionLead}>
                Whether you manage livestock every morning or travel from farm to farm advising producers, every tool works together seamlessly.
              </Text>
            </View>

            <View style={[styles.featureGrid, isWide && styles.featureGrid3, isMedium && !isWide && styles.featureGrid2]}>
              {FEATURES.map((feat) => (
                <View
                  key={feat.title}
                  style={[
                    styles.featureCard,
                    isWide ? { width: '31.8%' } : isMedium ? { width: '48.5%' } : { width: '100%' },
                  ]}
                >
                  <View style={styles.featureCardTop}>
                    <View style={[styles.featureIconWrap, { backgroundColor: feat.toneBg }]}>
                      <Ionicons name={feat.icon} size={22} color={feat.tone} />
                    </View>
                    <View style={[styles.featureTagPill, { backgroundColor: feat.toneBg }]}>
                      <Text style={[styles.featureTagText, { color: feat.tone }]}>{feat.tag}</Text>
                    </View>
                  </View>
                  <Text style={styles.featureCardTitle}>{feat.title}</Text>
                  <Text style={styles.featureCardDesc}>{feat.desc}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* SECTION 3: TAILORED EXPERIENCES (FARMER vs VET / ADVISOR) */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.roles = e.nativeEvent.layout.y;
          }}
          style={[styles.sectionBand, styles.sectionTint]}
        >
          <View style={styles.container}>
            <View style={styles.sectionIntro}>
              <Text style={styles.sectionKicker}>TWO DEDICATED EXPERIENCES</Text>
              <Text style={styles.sectionHeading}>
                Different workspaces for Farmers and Vets / Advisors
              </Text>
              <Text style={styles.sectionLead}>
                LinkedFarm adapts automatically to your role when you sign in—giving Farmers full herd management and giving Advisors a clean clinical visit & publishing workspace.
              </Text>
            </View>

            {/* Interactive Animated Role Switcher */}
            <View style={styles.roleSwitchBar}>
              <Pressable
                onPress={() => handleSelectRole('farmer')}
                style={[
                  styles.roleSwitchBtn,
                  selectedRole === 'farmer' && styles.roleSwitchBtnFarmer,
                ]}
              >
                <Ionicons
                  name="leaf-outline"
                  size={18}
                  color={selectedRole === 'farmer' ? '#FFFFFF' : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.roleSwitchText,
                    selectedRole === 'farmer' && styles.roleSwitchTextActive,
                  ]}
                >
                  Farmer Experience
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleSelectRole('advisor')}
                style={[
                  styles.roleSwitchBtn,
                  selectedRole === 'advisor' && styles.roleSwitchBtnAdvisor,
                ]}
              >
                <Ionicons
                  name="medkit-outline"
                  size={18}
                  color={selectedRole === 'advisor' ? '#FFFFFF' : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.roleSwitchText,
                    selectedRole === 'advisor' && styles.roleSwitchTextActive,
                  ]}
                >
                  Vet / Advisor Experience
                </Text>
              </Pressable>
            </View>

            {/* Animated Role Showcase Card */}
            <Animated.View
              style={[
                styles.roleStageCard,
                {
                  backgroundColor: currentRole.accentBg,
                  opacity: rolePanelFade,
                  transform: [{ translateY: rolePanelSlide }],
                },
                isWide && styles.roleStageRow,
              ]}
            >
              <View style={[styles.roleStageLeft, isWide && { flex: 1.15 }]}>
                <View style={[styles.roleBadgePill, { backgroundColor: currentRole.accentSoft }]}>
                  <Text style={[styles.roleBadgeText, { color: currentRole.accent }]}>
                    {currentRole.badge}
                  </Text>
                </View>

                <Text style={styles.roleStageTitle}>{currentRole.title}</Text>
                <Text style={styles.roleStageSub}>{currentRole.subtitle}</Text>

                <View style={{ gap: 14, marginTop: 4 }}>
                  {currentRole.highlights.map((h) => (
                    <View key={h.title} style={styles.roleHighlightRow}>
                      <View style={styles.roleHighlightIcon}>
                        <Ionicons name={h.icon} size={18} color="#86EFAC" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.roleHighlightTitle}>{h.title}</Text>
                        <Text style={styles.roleHighlightDesc}>{h.desc}</Text>
                      </View>
                    </View>
                  ))}
                </View>

                <View style={{ alignSelf: 'flex-start', marginTop: 8 }}>
                  <Button
                    label={currentRole.ctaLabel}
                    size="lg"
                    icon="arrow-forward-outline"
                    onPress={() => onGoToAuth('register', currentRole.key)}
                  />
                </View>
              </View>

              {/* Right Animated Role Journey Steps */}
              <View style={[styles.roleStageRight, isWide && { flex: 0.95 }]}>
                <View style={styles.rolePreviewBox}>
                  <View style={styles.rolePreviewHeader}>
                    <Text style={styles.rolePreviewTitle}>{currentRole.previewTitle}</Text>
                    <Text style={styles.rolePreviewBadge}>Role Flow</Text>
                  </View>

                  <View style={styles.metricRow}>
                    {currentRole.previewMetrics.map((m) => (
                      <View key={m.label} style={styles.metricPill}>
                        <Text style={styles.metricValue}>{m.value}</Text>
                        <Text style={styles.metricLabel}>{m.label}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={{ gap: 10, marginTop: 6 }}>
                    {currentRole.steps.map((st) => (
                      <View key={st.step} style={styles.journeyStepRow}>
                        <View style={styles.journeyNumBox}>
                          <Text style={styles.journeyNum}>{st.step}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.journeyTitle}>{st.title}</Text>
                          <Text style={styles.journeyDetail}>{st.detail}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </Animated.View>

            {/* Quick Side-by-Side Comparison Strip */}
            <View style={[styles.compareGrid, isMedium && styles.compareGridRow]}>
              <View style={[styles.compareCard, { borderColor: '#BBF7D0' }]}>
                <View style={styles.compareHeader}>
                  <Ionicons name="leaf" size={20} color="#15803D" />
                  <Text style={styles.compareTitle}>What Farmers Receive</Text>
                </View>
                {[
                  'Full Farm, Herd & Animal Medical Logs',
                  '24/7 AI Farm Assistant with herd context',
                  'Vet Booking + One-Tap Animal Record Consent',
                  'Marketplace Orders & Tailored Species Guides',
                ].map((line) => (
                  <View key={line} style={styles.checkLine}>
                    <Ionicons name="checkmark-circle" size={16} color="#16A34A" />
                    <Text style={styles.checkText}>{line}</Text>
                  </View>
                ))}
              </View>

              <View style={[styles.compareCard, { borderColor: '#99F6E4' }]}>
                <View style={styles.compareHeader}>
                  <Ionicons name="medkit" size={20} color="#0F766E" />
                  <Text style={styles.compareTitle}>What Vets & Advisors Receive</Text>
                </View>
                {[
                  'Clean Advisor Portal focused on client visits',
                  'Request & View Farmer-Approved Animal History',
                  'Publish Articles that Notify Matching Farmers',
                  'Access Open Farm Jobs & Alerts Instantly',
                ].map((line) => (
                  <View key={line} style={styles.checkLine}>
                    <Ionicons name="checkmark-circle" size={16} color="#0F766E" />
                    <Text style={styles.checkText}>{line}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* SECTION 4: ANIMATED HOW IT WORKS WALKTHROUGH */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.workflow = e.nativeEvent.layout.y;
          }}
          style={styles.sectionBand}
        >
          <View style={styles.container}>
            <View style={styles.sectionIntro}>
              <Text style={styles.sectionKicker}>HOW IT WORKS TOGETHER</Text>
              <Text style={styles.sectionHeading}>
                See how Farmers and Advisors collaborate step by step
              </Text>
              <Text style={styles.sectionLead}>
                Click any step below to explore how information, AI guidance, veterinary care, and farm supplies flow seamlessly.
              </Text>
            </View>

            {/* Step Selector Pills */}
            <View style={styles.stepTabsRow}>
              {WORKFLOW_STEPS.map((st, idx) => {
                const active = idx === activeWorkflowStep;
                return (
                  <Pressable
                    key={st.num}
                    onPress={() => setActiveWorkflowStep(idx)}
                    style={[styles.stepTabBtn, active && styles.stepTabBtnActive]}
                  >
                    <Text style={[styles.stepTabNum, active && styles.stepTabNumActive]}>
                      {st.num}
                    </Text>
                    <Text
                      style={[styles.stepTabTitle, active && styles.stepTabTitleActive]}
                      numberOfLines={1}
                    >
                      {st.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Animated Progress Bar */}
            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
            </View>

            {/* Active Step Animated Split Card */}
            <Animated.View style={[styles.workflowDetailCard, { opacity: stepFade }]}>
              <View style={styles.workflowStepHeader}>
                <View style={styles.workflowIconCircle}>
                  <Ionicons name={currentStep.icon} size={22} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.workflowStepTag}>STEP {currentStep.num} OF 04</Text>
                  <Text style={styles.workflowStepHeading}>{currentStep.title}</Text>
                </View>
              </View>

              <View style={[styles.workflowSplit, isMedium && styles.workflowSplitRow]}>
                <View style={styles.workflowPaneFarmer}>
                  <View style={styles.workflowPaneBadge}>
                    <Ionicons name="leaf-outline" size={14} color="#15803D" />
                    <Text style={[styles.workflowPaneLabel, { color: '#15803D' }]}>
                      FARMER VIEW
                    </Text>
                  </View>
                  <Text style={styles.workflowPaneBody}>{currentStep.farmerText}</Text>
                </View>

                <View style={styles.workflowPaneAdvisor}>
                  <View style={styles.workflowPaneBadge}>
                    <Ionicons name="medkit-outline" size={14} color="#0F766E" />
                    <Text style={[styles.workflowPaneLabel, { color: '#0F766E' }]}>
                      VET / ADVISOR VIEW
                    </Text>
                  </View>
                  <Text style={styles.workflowPaneBody}>{currentStep.advisorText}</Text>
                </View>
              </View>
            </Animated.View>

            {/* Also For Sellers & Workers Strip */}
            <View style={[styles.otherRolesBar, isMedium && styles.otherRolesBarRow]}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.otherRolesTitle}>
                  Also built for Marketplace Sellers & Farm Workers
                </Text>
                <Text style={styles.otherRolesSub}>
                  Sell feed, veterinary inputs, and equipment directly to farms, or apply for open agricultural jobs.
                </Text>
              </View>
              <View style={styles.otherRolesBtns}>
                <Button
                  label="Sell Products"
                  variant="secondary"
                  size="sm"
                  icon="storefront-outline"
                  onPress={() => onGoToAuth('register', 'seller')}
                />
                <Button
                  label="Find Farm Work"
                  variant="secondary"
                  size="sm"
                  icon="hammer-outline"
                  onPress={() => onGoToAuth('register', 'worker')}
                />
              </View>
            </View>
          </View>
        </View>

        {/* SECTION 5: BOTTOM CTA & FOOTER */}
        <View style={styles.footerBand}>
          <View style={styles.container}>
            <View style={[styles.ctaBanner, isWide && styles.ctaBannerRow]}>
              <View style={{ flex: 1, gap: 8 }}>
                <View style={styles.footerLogoRow}>
                  <View style={styles.footerLogoBox}>
                    <Image source={LOGO} style={styles.navLogoImg} resizeMode="contain" />
                  </View>
                  <Text style={styles.footerBrandText}>LinkedFarm</Text>
                </View>
                <Text style={styles.ctaTitle}>
                  Ready to connect your farm or veterinary practice?
                </Text>
                <Text style={styles.ctaSub}>
                  Create a free account or sign in to access your personalized LinkedFarm workspace.
                </Text>
              </View>

              <View style={styles.ctaActions}>
                <Button
                  label="Create Account"
                  size="lg"
                  icon="person-add-outline"
                  onPress={() => onGoToAuth('register', 'farmer')}
                />
                <Pressable
                  onPress={() => onGoToAuth('login')}
                  style={styles.footerSignInBtn}
                >
                  <Ionicons name="log-in-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.footerSignInText}>Sign In</Text>
                </Pressable>
                <Pressable
                  onPress={() => setExploreModalOpen(true)}
                  style={styles.footerExploreBtn}
                >
                  <Text style={styles.footerExploreText}>Explore Marketplace, Vets & Jobs</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sign Up / Sign In Gate Modal for Explore */}
      <ModalSheet
        visible={exploreModalOpen}
        title="Sign Up or Sign In to Explore"
        subtitle="Registration is required to access LinkedFarm"
        onClose={closeExploreModal}
        width={460}
      >
        <View style={styles.gateModalBody}>
          <View style={styles.gateNoticeCard}>
            <View style={styles.gateIconBadge}>
              <Ionicons name="lock-closed-outline" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.gateTitle}>Account required before exploring</Text>
              <Text style={styles.gateDesc}>
                Exploring the Marketplace, Vets & Advisors, Farm Jobs, AI Assistant, and Learning Guides requires a LinkedFarm account. Sign up or sign in to continue.
              </Text>
            </View>
          </View>

          <View style={styles.gateActions}>
            <Button
              label="Create Account"
              size="lg"
              icon="person-add-outline"
              onPress={() => handleExploreGateChoice('register')}
              style={{ flex: 1 }}
            />
            <Button
              label="Sign In"
              variant="secondary"
              size="lg"
              icon="log-in-outline"
              onPress={() => handleExploreGateChoice('login')}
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
    zIndex: 20,
  },
  topNavInner: {
    width: '100%',
    maxWidth: 1160,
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
    width: 42,
    height: 42,
    borderRadius: 11,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#1B5E20',
    overflow: 'hidden',
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLogoImg: {
    width: '100%',
    height: '100%',
  },
  navBrandTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
  },
  navBrandSub: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navLinkBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.sm,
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
    maxWidth: 1160,
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  heroBand: {
    backgroundColor: colors.sidebarBg,
    paddingVertical: 48,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 36,
  },
  heroCopy: {
    gap: 18,
  },
  heroPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(134, 239, 172, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  heroPillText: {
    color: '#A7F3D0',
    fontSize: 12,
    fontWeight: '700',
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
    lineHeight: 24,
  },
  heroCtas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  heroSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.45)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  heroSecondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  heroSubLinks: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exploreLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  exploreLinkText: {
    color: '#A7F3D0',
    fontSize: 13,
    fontWeight: '600',
  },
  heroVisualWrap: {
    marginTop: 28,
  },
  ecosystemCard: {
    backgroundColor: '#143321',
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.28)',
    borderRadius: radii.xl,
    padding: 22,
    gap: 18,
    ...elevatedShadow,
  },
  ecosystemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ecosystemEyebrow: {
    color: '#86EFAC',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  liveDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
  },
  liveLabel: {
    color: '#E2EFE7',
    fontSize: 11,
    fontWeight: '600',
  },
  hubStage: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 16,
  },
  hubPulseRing: {
    position: 'absolute',
    top: 8,
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: '#4ADE80',
  },
  hubCore: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: '#86EFAC',
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubLogoImg: {
    width: '100%',
    height: '100%',
  },
  orbitRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  orbitNode: {
    flex: 1,
    borderRadius: radii.md,
    padding: 12,
    borderWidth: 1,
    gap: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  orbitNodeFarmer: {
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    borderColor: 'rgba(134, 239, 172, 0.35)',
  },
  orbitNodeAdvisor: {
    backgroundColor: 'rgba(20, 184, 166, 0.14)',
    borderColor: 'rgba(94, 234, 212, 0.35)',
  },
  orbitNodeTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  orbitNodeSub: {
    color: '#C7DBD0',
    fontSize: 11,
  },
  tickerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderRadius: radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  tickerBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#86EFAC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickerRole: {
    color: '#86EFAC',
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tickerText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionBand: {
    paddingVertical: 54,
  },
  sectionTint: {
    backgroundColor: '#EDF4EF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  sectionIntro: {
    maxWidth: 720,
    gap: 8,
    marginBottom: 28,
  },
  sectionKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
  },
  sectionHeading: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 34,
  },
  sectionLead: {
    fontSize: 15,
    color: colors.textSecondary,
    lineHeight: 23,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  featureGrid2: {
    justifyContent: 'space-between',
  },
  featureGrid3: {
    justifyContent: 'space-between',
  },
  featureCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 10,
  },
  featureCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTagPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  featureTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  featureCardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  featureCardDesc: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  roleSwitchBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  roleSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  roleSwitchBtnFarmer: {
    backgroundColor: '#15803D',
    borderColor: '#15803D',
  },
  roleSwitchBtnAdvisor: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  roleSwitchText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  roleSwitchTextActive: {
    color: '#FFFFFF',
  },
  roleStageCard: {
    borderRadius: radii.xl,
    padding: 28,
    gap: 24,
    ...elevatedShadow,
  },
  roleStageRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleStageLeft: {
    gap: 14,
  },
  roleBadgePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  roleStageTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    lineHeight: 32,
  },
  roleStageSub: {
    color: '#D1E3D8',
    fontSize: 14,
    lineHeight: 22,
  },
  roleHighlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  roleHighlightIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleHighlightTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  roleHighlightDesc: {
    color: '#B5CEBF',
    fontSize: 13,
    lineHeight: 19,
  },
  roleStageRight: {},
  rolePreviewBox: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    padding: 18,
    gap: 12,
  },
  rolePreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rolePreviewTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  rolePreviewBadge: {
    color: '#86EFAC',
    fontSize: 11,
    fontWeight: '700',
  },
  metricRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricPill: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: radii.md,
    padding: 10,
  },
  metricValue: {
    color: '#86EFAC',
    fontSize: 12,
    fontWeight: '800',
  },
  metricLabel: {
    color: '#B5CEBF',
    fontSize: 10,
    marginTop: 2,
  },
  journeyStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: radii.md,
    padding: 10,
  },
  journeyNumBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#86EFAC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  journeyNum: {
    color: '#0F2417',
    fontSize: 11,
    fontWeight: '800',
  },
  journeyTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  journeyDetail: {
    color: '#C7DBD0',
    fontSize: 12,
    lineHeight: 17,
  },
  compareGrid: {
    gap: 16,
    marginTop: 22,
  },
  compareGridRow: {
    flexDirection: 'row',
  },
  compareCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  compareHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  compareTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  checkLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  stepTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  stepTabBtn: {
    flex: 1,
    minWidth: 150,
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
  stepTabBtnActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryMid,
  },
  stepTabNum: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textMuted,
  },
  stepTabNumActive: {
    color: colors.primary,
  },
  stepTabTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  stepTabTitleActive: {
    color: colors.primary,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DCE6DF',
    overflow: 'hidden',
    marginBottom: 18,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primaryMid,
    borderRadius: 3,
  },
  workflowDetailCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    gap: 18,
  },
  workflowStepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  workflowIconCircle: {
    width: 46,
    height: 46,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workflowStepTag: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 0.6,
  },
  workflowStepHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  workflowSplit: {
    gap: 12,
  },
  workflowSplitRow: {
    flexDirection: 'row',
  },
  workflowPaneFarmer: {
    flex: 1,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: radii.md,
    padding: 16,
    gap: 8,
  },
  workflowPaneAdvisor: {
    flex: 1,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: radii.md,
    padding: 16,
    gap: 8,
  },
  workflowPaneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  workflowPaneLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  workflowPaneBody: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.text,
    fontWeight: '500',
  },
  otherRolesBar: {
    marginTop: 20,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: 18,
    gap: 14,
  },
  otherRolesBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  otherRolesTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  otherRolesSub: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  otherRolesBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  footerBand: {
    backgroundColor: colors.sidebarBg,
    paddingVertical: 42,
  },
  ctaBanner: {
    gap: 20,
  },
  ctaBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  footerLogoBox: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.4)',
    padding: 3,
  },
  footerBrandText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  ctaTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  ctaSub: {
    color: '#B5CEBF',
    fontSize: 14,
  },
  ctaActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  footerSignInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  footerSignInText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  footerExploreBtn: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  footerExploreText: {
    color: '#86EFAC',
    fontSize: 13,
    fontWeight: '600',
  },
  gateModalBody: {
    gap: 18,
  },
  gateNoticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#C8E6C9',
    borderRadius: radii.md,
    padding: 14,
  },
  gateIconBadge: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  gateTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  gateDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  gateActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
});
