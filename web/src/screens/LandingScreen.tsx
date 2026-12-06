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
import { Button, ModalSheet } from '../components/ui';
import { colors, elevatedShadow, radii } from '../theme/tokens';

const LOGO = require('../../assets/linkedfarm-logo.jpg');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

type AudienceKey = 'farmer' | 'advisor';
type SectionKey = 'features' | 'roles' | 'workflow';

interface FeatureDeckItem {
  tag: string;
  title: string;
  purpose: string;
}

interface RoleShowcaseItem {
  key: AudienceKey;
  kicker: string;
  modeBadge: string;
  headline: string;
  line1: string;
  line2: string;
  rightTag: string;
  rightTitle: string;
  points: { num: string; text: string }[];
  cta: string;
}

const FEATURE_CARDS: FeatureDeckItem[] = [
  {
    tag: 'LIVESTOCK',
    title: 'Herd Tracking',
    purpose: 'Keep cattle, poultry, and goats organized in one simple list.',
  },
  {
    tag: 'SMART CARE',
    title: 'Ask AI Anytime',
    purpose: 'Get fast feeding and animal care tips day or night.',
  },
  {
    tag: 'SPECIALISTS',
    title: 'Book a Vet',
    purpose: 'Find trusted animal advisors nearby and schedule farm visits.',
  },
  {
    tag: 'SUPPLIES',
    title: 'Farm Shop',
    purpose: 'Order feed, vaccines, and farm tools straight from verified sellers.',
  },
  {
    tag: 'GUIDES',
    title: 'Care Guides',
    purpose: 'Read short guides matched to the exact animals you raise.',
  },
  {
    tag: 'FARM WORK',
    title: 'Farm Jobs',
    purpose: 'Hire helping hands or find livestock work near your farm.',
  },
];

const ROLE_SHOWCASES: Record<AudienceKey, RoleShowcaseItem> = {
  farmer: {
    key: 'farmer',
    kicker: 'FOR FARMERS',
    modeBadge: 'FARMER',
    headline: 'Farmer Mode',
    line1: 'Track every animal, feed log, and health check in one calm place.',
    line2: 'Ask AI anytime or book a nearby vet and approve record access with one tap.',
    rightTag: 'WHAT YOU GET',
    rightTitle: 'Complete Farm Control',
    points: [
      { num: '01', text: 'Organize farms, breeds, vaccinations, and breeding logs' },
      { num: '02', text: 'Instant AI help plus local vet booking whenever needed' },
      { num: '03', text: 'Approve or hide animal history before any vet visits' },
    ],
    cta: 'Start as Farmer →',
  },
  advisor: {
    key: 'advisor',
    kicker: 'FOR VETS & ADVISORS',
    modeBadge: 'ADVISOR',
    headline: 'Advisor Mode',
    line1: 'Focus cleanly on farm visit requests, bookings, and animal care notes.',
    line2: 'Publish short practical guides that automatically reach farmers raising those species.',
    rightTag: 'WHAT YOU GET',
    rightTitle: 'Dedicated Visit Workspace',
    points: [
      { num: '01', text: 'Accept bookings and manage scheduled farm visits cleanly' },
      { num: '02', text: 'Read farmer-approved animal status before you travel out' },
      { num: '03', text: 'Post helpful articles that notify matching local farmers' },
    ],
    cta: 'Join as Vet / Advisor →',
  },
};

const WORKFLOW_CARDS = [
  {
    num: '01',
    kicker: 'STEP 01',
    title: 'Join Free',
    farmer: 'Sign up and add your farm and animals in two minutes.',
    advisor: 'Sign up and list your veterinary specialty and service area.',
    highlights: [
      { num: '01', text: 'Choose Farmer, Vet / Advisor, Seller, or Worker' },
      { num: '02', text: 'Simple profile setup built for mobile and desktop' },
      { num: '03', text: 'Your workspace adapts automatically to your role' },
    ],
  },
  {
    num: '02',
    kicker: 'STEP 02',
    title: 'Get Answers Fast',
    farmer: 'Ask AI anytime for feed or symptoms, or browse local vets.',
    advisor: 'Receive clear, organized visit requests from nearby farms.',
    highlights: [
      { num: '01', text: '24/7 AI answers tailored to livestock care' },
      { num: '02', text: 'Browse verified vets by location and specialty' },
      { num: '03', text: 'Book visits in just a few taps' },
    ],
  },
  {
    num: '03',
    kicker: 'STEP 03',
    title: 'Share & Advise',
    farmer: 'Approve animal notes safely with one tap when a vet asks.',
    advisor: 'Review approved animal history before arriving at the farm.',
    highlights: [
      { num: '01', text: 'Farmers keep full privacy control over records' },
      { num: '02', text: 'Vets arrive prepared with animal age and health notes' },
      { num: '03', text: 'Clear notifications keep both sides aligned' },
    ],
  },
  {
    num: '04',
    kicker: 'STEP 04',
    title: 'Grow Together',
    farmer: 'Order trusted supplies in the shop and read tailored guides.',
    advisor: 'Publish care guides that help more farms across the region.',
    highlights: [
      { num: '01', text: 'Direct feed, medicine, and tool orders in one shop' },
      { num: '02', text: 'Targeted learning articles matched to herd species' },
      { num: '03', text: 'Open farm jobs connect skilled workers and owners' },
    ],
  },
];

const LIVE_PULSES = [
  'Farmer adds a health check note',
  'AI shares quick feeding guidance',
  'Vet accepts a farm visit request',
  'Feed & medicine ordered in the shop',
];

const FEATURE_INTERVAL_MS = 3200;
const ROLE_INTERVAL_MS = 4500;
const WORKFLOW_INTERVAL_MS = 4000;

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

  // Feature Deck Carousel state (Image 1 pattern)
  const [activeFeature, setActiveFeature] = useState(0);
  const deckAnims = useRef(
    FEATURE_CARDS.map((_, idx) => {
      const len = FEATURE_CARDS.length;
      let diff = idx;
      if (diff > len / 2) diff -= len;
      return {
        x: new Animated.Value(diff * 220),
        scale: new Animated.Value(diff === 0 ? 1 : Math.abs(diff) === 1 ? 0.88 : 0.78),
        rot: new Animated.Value(diff * 6),
        opacity: new Animated.Value(Math.abs(diff) <= 1 ? (diff === 0 ? 1 : 0.9) : 0),
      };
    })
  ).current;
  const featureTimerBar = useRef(new Animated.Value(0)).current;

  // Dual Reveal Role Card state (Image 2 pattern)
  const [selectedRole, setSelectedRole] = useState<AudienceKey>('farmer');
  const [rolePaused, setRolePaused] = useState(false);
  const roleFade = useRef(new Animated.Value(1)).current;
  const roleSlide = useRef(new Animated.Value(0)).current;
  const roleTimerBar = useRef(new Animated.Value(0)).current;

  // 4-Step Workflow state (Auto-timer + Image 2 split reveal)
  const [activeStep, setActiveStep] = useState(0);
  const stepFade = useRef(new Animated.Value(1)).current;
  const stepTimerBar = useRef(new Animated.Value(0)).current;

  const [pulseIdx, setPulseIdx] = useState(0);
  const [exploreModalOpen, setExploreModalOpen] = useState(initialExplorePrompt);

  const heroFade = useRef(new Animated.Value(0)).current;
  const heroRise = useRef(new Animated.Value(18)).current;
  const hubPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (initialExplorePrompt) setExploreModalOpen(true);
  }, [initialExplorePrompt]);

  // Hero entrance + pulsing logo ring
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

  // Live ticker pulse
  useEffect(() => {
    const t = setInterval(() => setPulseIdx((i) => (i + 1) % LIVE_PULSES.length), 2500);
    return () => clearInterval(t);
  }, []);

  // Auto-advance Feature Deck Carousel + continuous countdown timer bar
  useEffect(() => {
    featureTimerBar.setValue(0);
    const barAnim = Animated.timing(featureTimerBar, {
      toValue: 1,
      duration: FEATURE_INTERVAL_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    barAnim.start();

    const timer = setTimeout(() => {
      setActiveFeature((prev) => (prev + 1) % FEATURE_CARDS.length);
    }, FEATURE_INTERVAL_MS);

    return () => {
      clearTimeout(timer);
      barAnim.stop();
    };
  }, [activeFeature, featureTimerBar]);

  // Animate Fanned Card positions whenever activeFeature or viewport width changes
  useEffect(() => {
    const len = FEATURE_CARDS.length;
    const xStep = isWide ? 240 : isMedium ? 165 : 92;
    const maxVisible = isWide ? 2 : 1;

    const anims = FEATURE_CARDS.map((_, idx) => {
      let diff = idx - activeFeature;
      if (diff > len / 2) diff -= len;
      if (diff < -len / 2) diff += len;

      const isVisible = Math.abs(diff) <= maxVisible;
      const targetX = isVisible ? diff * xStep : diff > 0 ? xStep * (maxVisible + 0.6) : -xStep * (maxVisible + 0.6);
      const targetScale = diff === 0 ? 1 : Math.abs(diff) === 1 ? 0.88 : 0.77;
      const targetRot = diff === 0 ? 0 : diff * 6;
      const targetOpacity = diff === 0 ? 1 : Math.abs(diff) === 1 ? 0.92 : isVisible ? 0.55 : 0;

      return Animated.parallel([
        Animated.timing(deckAnims[idx].x, {
          toValue: targetX,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(deckAnims[idx].scale, {
          toValue: targetScale,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(deckAnims[idx].rot, {
          toValue: targetRot,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(deckAnims[idx].opacity, {
          toValue: targetOpacity,
          duration: isVisible ? 380 : 180,
          easing: Easing.out(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
    });

    Animated.parallel(anims).start();
  }, [activeFeature, isWide, isMedium, deckAnims]);

  // Auto-advance Farmer vs Advisor Dual Reveal Card timer
  useEffect(() => {
    roleTimerBar.setValue(0);
    if (rolePaused) return;

    const barAnim = Animated.timing(roleTimerBar, {
      toValue: 1,
      duration: ROLE_INTERVAL_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    barAnim.start();

    const timer = setTimeout(() => {
      switchAudience(selectedRole === 'farmer' ? 'advisor' : 'farmer');
    }, ROLE_INTERVAL_MS);

    return () => {
      clearTimeout(timer);
      barAnim.stop();
    };
  }, [selectedRole, rolePaused, roleTimerBar]);

  // Auto-advance 4-Step How It Works timer
  useEffect(() => {
    stepTimerBar.setValue(0);
    const barAnim = Animated.timing(stepTimerBar, {
      toValue: 1,
      duration: WORKFLOW_INTERVAL_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    barAnim.start();

    stepFade.setValue(0.35);
    Animated.timing(stepFade, {
      toValue: 1,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();

    const timer = setTimeout(() => {
      setActiveStep((prev) => (prev + 1) % WORKFLOW_CARDS.length);
    }, WORKFLOW_INTERVAL_MS);

    return () => {
      clearTimeout(timer);
      barAnim.stop();
    };
  }, [activeStep, stepFade, stepTimerBar]);

  const switchAudience = (next: AudienceKey) => {
    if (next === selectedRole) return;
    setSelectedRole(next);
    roleFade.setValue(0.25);
    roleSlide.setValue(10);
    Animated.parallel([
      Animated.timing(roleFade, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(roleSlide, {
        toValue: 0,
        duration: 300,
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

  const featureBarWidth = featureTimerBar.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });
  const roleBarWidth = roleTimerBar.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });
  const stepBarWidth = stepTimerBar.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const roleData = ROLE_SHOWCASES[selectedRole];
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

        {/* SECTION 2: AUTO-CYCLING FANNED STACKED FEATURE DECK (Image 1 Pattern) */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.features = e.nativeEvent.layout.y;
          }}
          style={styles.sectionBand}
        >
          <View style={styles.container}>
            <View style={styles.sectionHeaderSpread}>
              <View style={styles.sectionIntroCompact}>
                <Text style={styles.sectionKicker}>WHAT YOU CAN DO</Text>
                <Text style={styles.sectionHeading}>Built for everyday farm work</Text>
              </View>
              <Text style={styles.timerHint}>
                Auto-switching • {activeFeature + 1} / {FEATURE_CARDS.length}
              </Text>
            </View>

            {/* Stacked Tilted Card Deck */}
            <View style={styles.deckStage}>
              {FEATURE_CARDS.map((card, idx) => {
                const len = FEATURE_CARDS.length;
                let diff = idx - activeFeature;
                if (diff > len / 2) diff -= len;
                if (diff < -len / 2) diff += len;
                const isCenter = diff === 0;
                const zIndex = isCenter ? 20 : Math.abs(diff) === 1 ? 10 : 4;

                const rotateStr = deckAnims[idx].rot.interpolate({
                  inputRange: [-18, 0, 18],
                  outputRange: ['-18deg', '0deg', '18deg'],
                });

                return (
                  <Animated.View
                    key={card.title}
                    style={[
                      styles.deckCardWrap,
                      {
                        zIndex,
                        opacity: deckAnims[idx].opacity,
                        transform: [
                          { translateX: deckAnims[idx].x },
                          { scale: deckAnims[idx].scale },
                          { rotate: rotateStr },
                        ],
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => setActiveFeature(idx)}
                      style={[
                        styles.deckCard,
                        isCenter ? styles.deckCardActive : styles.deckCardSide,
                      ]}
                    >
                      <View style={styles.deckTagPill}>
                        <Text style={styles.deckTagText}>{card.tag}</Text>
                      </View>
                      <Text style={styles.deckTitle}>{card.title}</Text>
                      <View
                        style={[
                          styles.deckPurposeBox,
                          isCenter ? styles.deckPurposeBoxActive : styles.deckPurposeBoxSide,
                        ]}
                      >
                        <Text style={styles.deckPurposeText}>{card.purpose}</Text>
                      </View>
                    </Pressable>
                  </Animated.View>
                );
              })}
            </View>

            {/* Auto-Timer Bar + Clickable Deck Tabs */}
            <View style={styles.deckFooterControls}>
              <View style={styles.timerTrackSlim}>
                <Animated.View style={[styles.timerFillSlim, { width: featureBarWidth }]} />
              </View>
              <View style={styles.deckPillsRow}>
                {FEATURE_CARDS.map((card, idx) => {
                  const active = idx === activeFeature;
                  return (
                    <Pressable
                      key={card.title}
                      onPress={() => setActiveFeature(idx)}
                      style={[styles.deckPillBtn, active && styles.deckPillBtnActive]}
                    >
                      <Text style={[styles.deckPillText, active && styles.deckPillTextActive]}>
                        {card.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        {/* SECTION 3: DUAL INTERACTIVE REVEAL — FARMER vs VET / ADVISOR (Image 2 Pattern + Timer) */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.roles = e.nativeEvent.layout.y;
          }}
          style={[styles.sectionBand, styles.sectionTint]}
        >
          <View style={styles.container}>
            <View style={styles.sectionHeaderSpread}>
              <View style={styles.sectionIntroCompact}>
                <Text style={styles.sectionKicker}>TAILORED BY ROLE</Text>
                <Text style={styles.sectionHeading}>Different tools for Farmers and Vets</Text>
                <Text style={styles.sectionLead}>
                  Switches automatically or tap/hover a card to preview the other role.
                </Text>
              </View>

              <View style={styles.roleTabs}>
                <Pressable
                  onPress={() => switchAudience('farmer')}
                  style={[styles.roleTab, selectedRole === 'farmer' && styles.roleTabActive]}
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
                  style={[styles.roleTab, selectedRole === 'advisor' && styles.roleTabActive]}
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
            </View>

            {/* Dual Side-by-Side Reveal Pair */}
            <Animated.View
              style={[
                styles.revealPair,
                isWide && styles.revealPairWide,
                { opacity: roleFade, transform: [{ translateY: roleSlide }] },
              ]}
            >
              {/* Left Interactive Reveal Card */}
              <Pressable
                onPress={() => switchAudience(selectedRole === 'farmer' ? 'advisor' : 'farmer')}
                onHoverIn={() => setRolePaused(true)}
                onHoverOut={() => setRolePaused(false)}
                style={styles.revealLeftCard}
              >
                <View style={styles.revealLeftTop}>
                  <Text style={styles.revealKicker}>{roleData.kicker}</Text>
                  <View style={styles.revealBadgePill}>
                    <Text style={styles.revealBadgeText}>{roleData.modeBadge}</Text>
                  </View>
                </View>

                <View style={styles.revealLeftBody}>
                  <Text style={styles.revealHeadline}>{roleData.headline}</Text>
                  <Text style={styles.revealCopy}>{roleData.line1}</Text>
                  <Text style={styles.revealCopyMuted}>{roleData.line2}</Text>
                </View>

                <View style={styles.revealBottomRow}>
                  <Text style={styles.revealPrompt}>
                    Tap to switch to {selectedRole === 'farmer' ? 'Advisor Mode' : 'Farmer Mode'}
                  </Text>
                  <Text style={styles.revealArrow}>→</Text>
                </View>
              </Pressable>

              {/* Right Checklist Spotlight Card + Pill CTA */}
              <View
                onPointerEnter={() => setRolePaused(true)}
                onPointerLeave={() => setRolePaused(false)}
                style={styles.revealRightCard}
              >
                <View style={styles.revealRightHeader}>
                  <View style={styles.revealNumBadge}>
                    <Text style={styles.revealNumBadgeText}>
                      {selectedRole === 'farmer' ? 'F' : 'V'}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.revealRightTag}>{roleData.rightTag}</Text>
                    <Text style={styles.revealRightTitle}>{roleData.rightTitle}</Text>
                  </View>
                </View>

                <View style={styles.revealPointsList}>
                  {roleData.points.map((pt) => (
                    <View key={pt.num} style={styles.revealPointRow}>
                      <View style={styles.revealPointPill}>
                        <Text style={styles.revealPointNum}>{pt.num}</Text>
                      </View>
                      <Text style={styles.revealPointText}>{pt.text}</Text>
                    </View>
                  ))}
                </View>

                <Pressable
                  onPress={() => onGoToAuth('register', roleData.key)}
                  style={styles.revealCtaBtn}
                >
                  <Text style={styles.revealCtaText}>{roleData.cta}</Text>
                </Pressable>
              </View>
            </Animated.View>

            {/* Auto-Timer Bar for Role Switch */}
            <View style={[styles.timerTrackSlim, { marginTop: 14 }]}>
              <Animated.View style={[styles.timerFillSlim, { width: roleBarWidth }]} />
            </View>
          </View>
        </View>

        {/* SECTION 4: HOW IT WORKS IN 4 AUTO-TIMED STEPS (Dual Card Reveal) */}
        <View
          onLayout={(e) => {
            sectionOffsets.current.workflow = e.nativeEvent.layout.y;
          }}
          style={styles.sectionBand}
        >
          <View style={styles.container}>
            <View style={styles.sectionHeaderSpread}>
              <View style={styles.sectionIntroCompact}>
                <Text style={styles.sectionKicker}>HOW IT WORKS</Text>
                <Text style={styles.sectionHeading}>Simple from day one</Text>
              </View>
              <Text style={styles.timerHint}>
                Step {activeStep + 1} of {WORKFLOW_CARDS.length}
              </Text>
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
              <Animated.View style={[styles.progressFill, { width: stepBarWidth }]} />
            </View>

            {/* Animated Dual Step Cards */}
            <Animated.View
              style={[
                styles.revealPair,
                isWide && styles.revealPairWide,
                { opacity: stepFade },
              ]}
            >
              <View style={styles.stepCardLeft}>
                <Text style={styles.revealKicker}>{stepData.kicker}</Text>
                <Text style={styles.stepMainTitle}>{stepData.title}</Text>
                <View style={styles.stepRoleSubBox}>
                  <Text style={styles.stepPaneTag}>FARMER</Text>
                  <Text style={styles.stepPaneText}>{stepData.farmer}</Text>
                </View>
                <View style={styles.stepRoleSubBoxAlt}>
                  <Text style={styles.stepPaneTag}>VET / ADVISOR</Text>
                  <Text style={styles.stepPaneText}>{stepData.advisor}</Text>
                </View>
              </View>

              <View style={styles.revealRightCard}>
                <Text style={styles.revealKicker}>STEP HIGHLIGHTS</Text>
                <View style={styles.revealPointsList}>
                  {stepData.highlights.map((h) => (
                    <View key={h.num} style={styles.revealPointRow}>
                      <View style={styles.revealPointPill}>
                        <Text style={styles.revealPointNum}>{h.num}</Text>
                      </View>
                      <Text style={styles.revealPointText}>{h.text}</Text>
                    </View>
                  ))}
                </View>
                <Pressable
                  onPress={() => setActiveStep((prev) => (prev + 1) % WORKFLOW_CARDS.length)}
                  style={styles.stepNextBtn}
                >
                  <Text style={styles.stepNextBtnText}>Next Step →</Text>
                </Pressable>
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
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroTitle: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    color: colors.textSecondary,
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
    borderColor: colors.primaryMid,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  heroSecondaryText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  exploreLink: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  exploreLinkText: {
    color: colors.primaryMid,
    fontSize: 13,
    fontWeight: '700',
  },
  heroCardWrap: {
    marginTop: 24,
  },
  hubCard: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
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
    borderColor: colors.primaryLight,
  },
  hubLogoFrame: {
    width: 82,
    height: 82,
    borderRadius: 22,
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: colors.primaryMid,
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
    backgroundColor: colors.primaryTint,
    borderColor: colors.borderStrong,
  },
  miniFlashAdvisor: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.borderStrong,
  },
  miniFlashTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  miniFlashSub: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  pulseStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primaryLight,
  },
  pulseText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionBand: {
    paddingVertical: 48,
  },
  sectionTint: {
    backgroundColor: colors.primaryTint,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  sectionHeaderSpread: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 14,
    marginBottom: 22,
  },
  sectionIntroCompact: {
    gap: 6,
    maxWidth: 620,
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
  timerHint: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },

  /* Image 1: Stacked Fanned Feature Deck */
  deckStage: {
    height: 290,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  deckCardWrap: {
    position: 'absolute',
    width: '100%',
    maxWidth: 370,
  },
  deckCard: {
    borderRadius: radii.xl,
    padding: 24,
    minHeight: 232,
    justifyContent: 'space-between',
    borderWidth: 1,
    ...elevatedShadow,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  deckCardActive: {
    backgroundColor: colors.surface,
    borderColor: colors.primaryMid,
  },
  deckCardSide: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.borderStrong,
  },
  deckTagPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  deckTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.primary,
  },
  deckTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginVertical: 10,
  },
  deckPurposeBox: {
    borderRadius: radii.md,
    padding: 14,
    borderWidth: 1,
  },
  deckPurposeBoxActive: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.border,
  },
  deckPurposeBoxSide: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  deckPurposeText: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  deckFooterControls: {
    marginTop: 12,
    gap: 12,
    alignItems: 'center',
  },
  timerTrackSlim: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  timerFillSlim: {
    height: '100%',
    backgroundColor: colors.primaryMid,
    borderRadius: 2,
  },
  deckPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  deckPillBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  deckPillBtnActive: {
    backgroundColor: colors.primaryMid,
    borderColor: colors.primaryMid,
  },
  deckPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  deckPillTextActive: {
    color: '#FFFFFF',
  },

  /* Image 2: Dual Reveal Pair */
  roleTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  roleTab: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  roleTabActive: {
    backgroundColor: colors.primaryMid,
    borderColor: colors.primaryMid,
  },
  roleTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  roleTabTextActive: {
    color: '#FFFFFF',
  },
  revealPair: {
    gap: 16,
  },
  revealPairWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  revealLeftCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 26,
    justifyContent: 'space-between',
    gap: 18,
    ...elevatedShadow,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  revealLeftTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  revealKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.primary,
  },
  revealBadgePill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  revealBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },
  revealLeftBody: {
    gap: 10,
  },
  revealHeadline: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  revealCopy: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
    fontWeight: '600',
  },
  revealCopyMuted: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  revealBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  revealPrompt: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryMid,
  },
  revealArrow: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryMid,
  },
  revealRightCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 26,
    justifyContent: 'space-between',
    gap: 18,
    ...elevatedShadow,
  },
  revealRightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  revealNumBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revealNumBadgeText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  revealRightTag: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.primaryMid,
  },
  revealRightTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  revealPointsList: {
    gap: 12,
  },
  revealPointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  revealPointPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revealPointNum: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },
  revealPointText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  revealCtaBtn: {
    backgroundColor: colors.primaryMid,
    borderRadius: radii.pill,
    paddingVertical: 14,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  revealCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  /* Section 4: Workflow Auto-Timed Dual Cards */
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
    backgroundColor: colors.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primaryMid,
    borderRadius: 3,
  },
  stepCardLeft: {
    flex: 1,
    backgroundColor: colors.primaryTint,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 26,
    gap: 12,
  },
  stepMainTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: colors.text,
  },
  stepRoleSubBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 14,
    gap: 4,
  },
  stepRoleSubBoxAlt: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 14,
    gap: 4,
  },
  stepPaneTag: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: colors.primary,
  },
  stepPaneText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    lineHeight: 20,
  },
  stepNextBtn: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryMid,
    borderRadius: radii.pill,
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  stepNextBtnText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  extraRolesRow: {
    marginTop: 18,
    backgroundColor: colors.surface,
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
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 36,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  footerTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  footerSub: {
    color: colors.textSecondary,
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
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  footerSignText: {
    color: colors.text,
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
