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
    tag: 'HERD',
    title: 'Animals',
    purpose: 'Track cattle, poultry, and goats.',
  },
  {
    tag: 'CARE',
    title: 'Assistant',
    purpose: 'Instant AI feeding and health tips.',
  },
  {
    tag: 'VETS',
    title: 'Advisors',
    purpose: 'Book verified vets near your farm.',
  },
  {
    tag: 'SHOP',
    title: 'Marketplace',
    purpose: 'Order feed, medicine, and tools.',
  },
  {
    tag: 'LEARN',
    title: 'Guides',
    purpose: 'Short articles matched to your herd.',
  },
  {
    tag: 'WORK',
    title: 'Jobs',
    purpose: 'Hire farm hands or find work.',
  },
];

const ROLE_SHOWCASES: Record<AudienceKey, RoleShowcaseItem> = {
  farmer: {
    key: 'farmer',
    kicker: 'FARMER',
    modeBadge: 'HERD',
    headline: 'Farmer',
    line1: 'Log vaccinations, meals, and herd health daily.',
    line2: 'Get AI help and book trusted vets fast.',
    rightTag: 'BENEFITS',
    rightTitle: 'Highlights',
    points: [
      { num: '01', text: 'Cattle, goat, and poultry logs' },
      { num: '02', text: 'Instant AI feeding advice' },
      { num: '03', text: 'One-tap record sharing control' },
    ],
    cta: 'Start as Farmer',
  },
  advisor: {
    key: 'advisor',
    kicker: 'ADVISOR',
    modeBadge: 'VETS',
    headline: 'Advisor',
    line1: 'Manage farm visit requests in one queue.',
    line2: 'Reach farmers raising the species you treat.',
    rightTag: 'BENEFITS',
    rightTitle: 'Highlights',
    points: [
      { num: '01', text: 'Clean client visit scheduling' },
      { num: '02', text: 'Read approved animal logs early' },
      { num: '03', text: 'Publish species care guides' },
    ],
    cta: 'Join as Advisor',
  },
};

const WORKFLOW_CARDS = [
  {
    num: '01',
    kicker: 'STEP 01',
    title: 'Register',
    farmer: 'Create your farm and add herd count.',
    advisor: 'Verify specialty, rates, and region.',
    highlights: [
      { num: '01', text: 'Role-tailored dashboard setup' },
      { num: '02', text: 'Works smoothly on phone or desktop' },
      { num: '03', text: 'Ready to use in minutes' },
    ],
  },
  {
    num: '02',
    kicker: 'STEP 02',
    title: 'Consult',
    farmer: 'Chat with AI or request a nearby vet.',
    advisor: 'Review bookings and confirm visits.',
    highlights: [
      { num: '01', text: '24/7 livestock AI support' },
      { num: '02', text: 'Verified regional advisors' },
      { num: '03', text: 'Fast online or farm scheduling' },
    ],
  },
  {
    num: '03',
    kicker: 'STEP 03',
    title: 'Inspect',
    farmer: 'Grant temporary animal log access.',
    advisor: 'Check history before arriving on-site.',
    highlights: [
      { num: '01', text: 'Private owner-approved sharing' },
      { num: '02', text: 'Clear health and feed context' },
      { num: '03', text: 'Direct visit status updates' },
    ],
  },
  {
    num: '04',
    kicker: 'STEP 04',
    title: 'Supply',
    farmer: 'Order feed and read species articles.',
    advisor: 'Share guides with local farm owners.',
    highlights: [
      { num: '01', text: 'Feed and medicine in one shop' },
      { num: '02', text: 'Articles matched to your animals' },
      { num: '03', text: 'Trusted rural job hiring' },
    ],
  },
];

function CarouselDotsBar({
  count,
  activeIndex,
  onChange,
}: {
  count: number;
  activeIndex: number;
  onChange: (index: number) => void;
}) {
  const prev = () => onChange((activeIndex - 1 + count) % count);
  const next = () => onChange((activeIndex + 1) % count);

  return (
    <View style={styles.carouselNavRow}>
      <Pressable onPress={prev} style={styles.carouselCircleBtn}>
        <View style={styles.chevronLeft} />
      </Pressable>

      <View style={styles.carouselDotsWrap}>
        {Array.from({ length: count }).map((_, idx) => {
          const active = idx === activeIndex;
          return (
            <Pressable
              key={idx}
              onPress={() => onChange(idx)}
              style={[styles.carouselDot, active && styles.carouselDotActive]}
            />
          );
        })}
      </View>

      <Pressable onPress={next} style={styles.carouselCircleBtn}>
        <View style={styles.chevronRight} />
      </Pressable>
    </View>
  );
}

const LIVE_PULSES = [
  'Farmer logs herd update',
  'AI shares feed tip',
  'Vet accepts farm visit',
  'Supplies ordered in shop',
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

  // Feature Deck Carousel state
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

  // Dual Rotating Role Cards state
  const [selectedRole, setSelectedRole] = useState<AudienceKey>('farmer');
  const [rolePaused, setRolePaused] = useState(false);
  const roleFade = useRef(new Animated.Value(1)).current;
  const roleScale = useRef(new Animated.Value(1)).current;
  const roleRot = useRef(new Animated.Value(0)).current;

  // 4-Step Rotating Workflow Cards state
  const [activeStep, setActiveStep] = useState(0);
  const stepFade = useRef(new Animated.Value(1)).current;
  const stepScale = useRef(new Animated.Value(1)).current;
  const stepRot = useRef(new Animated.Value(0)).current;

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

  // Auto-advance Feature Deck Carousel
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveFeature((prev) => (prev + 1) % FEATURE_CARDS.length);
    }, FEATURE_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [activeFeature]);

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

  // Auto-advance Rotating Farmer vs Advisor Cards
  useEffect(() => {
    if (rolePaused) return;
    const timer = setTimeout(() => {
      switchAudience(selectedRole === 'farmer' ? 'advisor' : 'farmer');
    }, ROLE_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [selectedRole, rolePaused]);

  // Auto-advance Rotating 4-Step Workflow Cards
  useEffect(() => {
    stepFade.setValue(0.35);
    stepScale.setValue(0.96);
    stepRot.setValue(activeStep % 2 === 0 ? -3 : 3);
    Animated.parallel([
      Animated.timing(stepFade, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(stepScale, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(stepRot, {
        toValue: 0,
        friction: 7,
        tension: 65,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    const timer = setTimeout(() => {
      setActiveStep((prev) => (prev + 1) % WORKFLOW_CARDS.length);
    }, WORKFLOW_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [activeStep, stepFade, stepScale, stepRot]);

  const switchAudience = (next: AudienceKey) => {
    if (next === selectedRole) return;
    setSelectedRole(next);
    roleFade.setValue(0.35);
    roleScale.setValue(0.96);
    roleRot.setValue(next === 'advisor' ? 3.5 : -3.5);
    Animated.parallel([
      Animated.timing(roleFade, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(roleScale, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(roleRot, {
        toValue: 0,
        friction: 7,
        tension: 65,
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
  const roleRotateStr = roleRot.interpolate({
    inputRange: [-6, 0, 6],
    outputRange: ['-6deg', '0deg', '6deg'],
  });
  const stepRotateStr = stepRot.interpolate({
    inputRange: [-6, 0, 6],
    outputRange: ['-6deg', '0deg', '6deg'],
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
                <Text style={styles.navLinkText}>Roles</Text>
              </Pressable>
              <Pressable onPress={() => scrollTo('workflow')} style={styles.navLinkBtn}>
                <Text style={styles.navLinkText}>Steps</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.navActions}>
            <Button label="Sign In" variant="ghost" size="sm" onPress={() => onGoToAuth('login')} />
            <Button label="Join" size="sm" onPress={() => onGoToAuth('register', 'farmer')} />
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
              <Text style={styles.heroKicker}>LINKEDFARM</Text>
              <Text style={styles.heroTitle}>Healthy herds. Trusted vets.</Text>
              <Text style={styles.heroSubtitle}>
                Track animals, ask AI, book vets, shop supplies.
              </Text>

              <View style={styles.heroCtas}>
                <Button
                  label="Farmer"
                  size="lg"
                  onPress={() => onGoToAuth('register', 'farmer')}
                />
                <Pressable
                  onPress={() => onGoToAuth('register', 'advisor')}
                  style={styles.heroSecondaryBtn}
                >
                  <Text style={styles.heroSecondaryText}>Advisor</Text>
                </Pressable>
              </View>

              <Pressable onPress={() => setExploreModalOpen(true)} style={styles.exploreLink}>
                <Text style={styles.exploreLinkText}>Explore</Text>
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
                    <Text style={styles.miniFlashTitle}>Farmers</Text>
                    <Text style={styles.miniFlashSub}>Herds & shop</Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      switchAudience('advisor');
                      scrollTo('roles');
                    }}
                    style={[styles.miniFlash, styles.miniFlashAdvisor]}
                  >
                    <Text style={styles.miniFlashTitle}>Advisors</Text>
                    <Text style={styles.miniFlashSub}>Visits & guides</Text>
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
                <Text style={styles.sectionKicker}>TOOLS</Text>
                <Text style={styles.sectionHeading}>Features</Text>
              </View>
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

            {/* Dot-Pill Controls (< o === o o >) */}
            <View style={styles.deckFooterControls}>
              <CarouselDotsBar
                count={FEATURE_CARDS.length}
                activeIndex={activeFeature}
                onChange={setActiveFeature}
              />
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
                <Text style={styles.sectionKicker}>ROLES</Text>
                <Text style={styles.sectionHeading}>Farmers & Advisors</Text>
                <Text style={styles.sectionLead}>Tap a card to switch.</Text>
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
                    Advisor
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Dual Rotating Rectangular Cards */}
            <Animated.View
              style={[
                styles.revealPair,
                isWide && styles.revealPairWide,
                {
                  opacity: roleFade,
                  transform: [{ scale: roleScale }, { rotate: roleRotateStr }],
                },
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
                    Switch to {selectedRole === 'farmer' ? 'Advisor' : 'Farmer'}
                  </Text>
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

            <View style={styles.deckFooterControls}>
              <CarouselDotsBar
                count={2}
                activeIndex={selectedRole === 'farmer' ? 0 : 1}
                onChange={(idx) => switchAudience(idx === 0 ? 'farmer' : 'advisor')}
              />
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
                <Text style={styles.sectionKicker}>WORKFLOW</Text>
                <Text style={styles.sectionHeading}>Steps</Text>
              </View>
            </View>

            {/* Rotating Dual Step Cards */}
            <Animated.View
              style={[
                styles.revealPair,
                isWide && styles.revealPairWide,
                {
                  opacity: stepFade,
                  transform: [{ scale: stepScale }, { rotate: stepRotateStr }],
                },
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
                <Text style={styles.revealKicker}>SUMMARY</Text>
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
                  <Text style={styles.stepNextBtnText}>Next</Text>
                </Pressable>
              </View>
            </Animated.View>

            <View style={styles.deckFooterControls}>
              <CarouselDotsBar
                count={WORKFLOW_CARDS.length}
                activeIndex={activeStep}
                onChange={setActiveStep}
              />
            </View>

            <View style={[styles.extraRolesRow, isMedium && styles.extraRolesRowWide]}>
              <Text style={styles.extraRolesText}>More roles</Text>
              <View style={styles.extraRolesBtns}>
                <Button
                  label="Seller"
                  variant="secondary"
                  size="sm"
                  onPress={() => onGoToAuth('register', 'seller')}
                />
                <Button
                  label="Worker"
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
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.footerTitle}>Get started</Text>
              <Text style={styles.footerSub}>Join LinkedFarm today.</Text>
            </View>
            <View style={styles.footerBtns}>
              <Button
                label="Register"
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
    marginTop: 18,
    alignItems: 'center',
  },
  carouselNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  carouselCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  chevronLeft: {
    width: 8,
    height: 8,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.textSecondary,
    transform: [{ rotate: '45deg' }, { translateX: 1 }],
  },
  chevronRight: {
    width: 8,
    height: 8,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: colors.textSecondary,
    transform: [{ rotate: '45deg' }, { translateX: -1 }],
  },
  carouselDotsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  carouselDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.borderStrong,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  carouselDotActive: {
    width: 28,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primaryMid,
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
