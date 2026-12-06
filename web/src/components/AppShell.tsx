import React from 'react';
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

const LOGO = require('../../assets/linkedfarm-logo.jpg');
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { AvatarCircle, Button, StatusPill } from './ui';
import { NavRoute } from '../screens/DashboardScreen';
import { colors, radii } from '../theme/tokens';

interface NavItem {
  id: NavRoute;
  label: string;
  badge?: number;
}

const ROUTE_TITLES: Record<NavRoute, { title: string; subtitle: string }> = {
  dashboard: { title: 'Home', subtitle: 'Your daily farm summary' },
  farms: { title: 'My Farms', subtitle: 'Manage your farms and land' },
  animals: { title: 'My Animals', subtitle: 'Health, feeding, and breeding logs' },
  ai: { title: 'AI Farm Assistant', subtitle: 'Ask questions about animal care' },
  advisors: { title: 'Vets & Advisors', subtitle: 'Book specialists and track visits' },
  marketplace: { title: 'Marketplace', subtitle: 'Shop feed, supplies, and equipment' },
  jobs: { title: 'Farm Jobs', subtitle: 'Find work or hire farm helpers' },
  learning: { title: 'Learning', subtitle: 'Practical guides and training' },
  notifications: { title: 'Notifications', subtitle: 'Updates on visits, orders, and jobs' },
  profile: { title: 'Account', subtitle: 'Profile details and password' },
  admin: { title: 'Admin', subtitle: 'Users, guides, and activity' },
};

export function AppShell({
  route,
  onNavigate,
  onOpenAuth,
  children,
}: {
  route: NavRoute;
  onNavigate: (r: NavRoute) => void;
  onOpenAuth: () => void;
  children: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const { user, unreadNotifications } = useAuth();
  const cart = useCart();

  const isAdvisor = user?.role === 'advisor';

  const navItems: NavItem[] = isAdvisor
    ? [
        { id: 'advisors', label: 'My Visits' },
        { id: 'jobs', label: 'Jobs' },
        { id: 'learning', label: 'Post Articles' },
        {
          id: 'notifications',
          label: 'Alerts',
          badge: unreadNotifications > 0 ? unreadNotifications : undefined,
        },
        { id: 'profile', label: 'Account' },
      ]
    : [
        { id: 'dashboard', label: 'Home' },
        ...(user?.role === 'farmer'
          ? [
              { id: 'farms' as NavRoute, label: 'My Farms' },
              { id: 'animals' as NavRoute, label: 'Animals' },
            ]
          : []),
        { id: 'ai', label: 'AI Assistant' },
        { id: 'advisors', label: 'Vets & Advisors' },
        {
          id: 'marketplace',
          label: 'Marketplace',
          badge: cart.count > 0 ? cart.count : undefined,
        },
        { id: 'jobs', label: 'Jobs' },
        { id: 'learning', label: 'Learning' },
        {
          id: 'notifications',
          label: 'Alerts',
          badge: unreadNotifications > 0 ? unreadNotifications : undefined,
        },
        ...(user?.role === 'admin'
          ? [{ id: 'admin' as NavRoute, label: 'Admin' }]
          : []),
      ];

  const meta =
    isAdvisor && route === 'advisors'
      ? { title: 'Advisor Portal', subtitle: 'Manage farmer visits and your profile' }
      : isAdvisor && route === 'jobs'
        ? { title: 'Available Jobs', subtitle: 'Browse open farm jobs and apply directly' }
        : isAdvisor && route === 'learning'
          ? { title: 'Farmer Articles', subtitle: 'Publish guides and notify farmers' }
          : ROUTE_TITLES[route];

  return (
    <View style={styles.root}>
      {/* Desktop Fixed Sidebar */}
      {isDesktop ? (
        <View style={styles.sidebar}>
          <Pressable
            onPress={() => onNavigate(isAdvisor ? 'advisors' : 'dashboard')}
            style={[styles.brandBox, Platform.OS === 'web' && ({ cursor: 'pointer' } as any)]}
          >
            <View style={styles.logoFrame}>
              <Image source={LOGO} style={styles.logoImg} resizeMode="contain" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.brandTitle}>LinkedFarm</Text>
              <Text style={styles.brandSub}>Smart Livestock Care</Text>
            </View>
          </Pressable>

          <ScrollView style={styles.navScroll} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 4 }}>
              {navItems.map((item) => {
                const active = route === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onNavigate(item.id)}
                    style={(state) => {
                      const hovered = (state as unknown as { hovered?: boolean }).hovered;
                      return [
                        styles.navItem,
                        hovered && !active && styles.navItemHover,
                        active && styles.navItemActive,
                      ];
                    }}
                  >
                    <View style={[styles.navDash, active && styles.navDashActive]} />
                    <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                      {item.label}
                    </Text>
                    {item.badge ? (
                      <View style={styles.navBadge}>
                        <Text style={styles.navBadgeText}>{item.badge}</Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.sidebarFooter}>
            {user ? (
              <Pressable onPress={() => onNavigate('profile')} style={styles.userTile}>
                <AvatarCircle name={user.full_name} size={36} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {user.full_name}
                  </Text>
                  <Text style={styles.userRole}>{user.role.toUpperCase()}</Text>
                </View>
              </Pressable>
            ) : (
              <Button label="Sign In / Join" size="sm" onPress={onOpenAuth} />
            )}
          </View>
        </View>
      ) : null}

      {/* Main Content Area */}
      <View style={styles.main}>
        {/* Sticky Top Header */}
        <View style={styles.topBar}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {!isDesktop ? (
              <Pressable
                onPress={() => onNavigate(isAdvisor ? 'advisors' : 'dashboard')}
                style={styles.mobileLogoFrame}
              >
                <Image source={LOGO} style={styles.mobileLogoImg} resizeMode="contain" />
              </Pressable>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={styles.pageTitle}>{meta.title}</Text>
              <Text style={styles.pageSub}>{meta.subtitle}</Text>
            </View>
          </View>

          <View style={styles.topActions}>
            {!isAdvisor ? (
              <Pressable onPress={() => onNavigate('marketplace')} style={styles.topTextBtn}>
                <Text style={styles.topTextBtnLabel}>Cart</Text>
                {cart.count > 0 ? (
                  <View style={styles.topBadgeInline}>
                    <Text style={styles.topBadgeText}>{cart.count}</Text>
                  </View>
                ) : null}
              </Pressable>
            ) : null}

            <Pressable onPress={() => onNavigate('notifications')} style={styles.topTextBtn}>
              <Text style={styles.topTextBtnLabel}>Alerts</Text>
              {unreadNotifications > 0 ? (
                <View style={[styles.topBadgeInline, { backgroundColor: colors.danger }]}>
                  <Text style={styles.topBadgeText}>{unreadNotifications}</Text>
                </View>
              ) : null}
            </Pressable>

            {user ? (
              <Pressable onPress={() => onNavigate('profile')} style={styles.topUserChip}>
                <AvatarCircle name={user.full_name} size={30} />
                {isDesktop ? <StatusPill label={user.role} /> : null}
              </Pressable>
            ) : (
              <Button label="Sign In" size="sm" onPress={onOpenAuth} />
            )}
          </View>
        </View>

        {/* Page Body */}
        <View style={styles.contentWrap}>{children}</View>

        {/* Mobile / Narrow Bottom Navigation */}
        {!isDesktop ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.bottomBar}
            contentContainerStyle={styles.bottomBarContent}
          >
            {navItems.map((item) => {
              const active = route === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => onNavigate(item.id)}
                  style={[styles.bottomItem, active && styles.bottomItemActive]}
                >
                  <View style={[styles.bottomDash, active && styles.bottomDashActive]} />
                  <Text style={[styles.bottomLabel, active && styles.bottomLabelActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.bg,
  },
  sidebar: {
    width: 248,
    backgroundColor: colors.sidebarBg,
    padding: 16,
    justifyContent: 'space-between',
    gap: 16,
  },
  brandBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  logoFrame: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(134, 239, 172, 0.35)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  mobileLogoFrame: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  mobileLogoImg: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  brandSub: {
    color: colors.sidebarMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  navScroll: {
    flex: 1,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  navItemHover: {
    backgroundColor: colors.sidebarHover,
  },
  navItemActive: {
    backgroundColor: colors.sidebarActive,
  },
  navDash: {
    width: 14,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  navDashActive: {
    width: 18,
    backgroundColor: '#86EFAC',
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.sidebarText,
  },
  navLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  navBadge: {
    backgroundColor: colors.accent,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  navBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#111827',
  },
  sidebarFooter: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  userTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255,255,255,0.07)',
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  userRole: {
    color: '#A7F3D0',
    fontSize: 10,
    fontWeight: '700',
  },
  main: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 12,
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  pageSub: {
    fontSize: 12,
    color: colors.textMuted,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  topTextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  topTextBtnLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  topBadgeInline: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  topBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  topUserChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 4,
    paddingRight: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    ...(Platform.OS === 'web' ? ({ cursor: 'pointer' } as any) : {}),
  },
  contentWrap: {
    flex: 1,
    padding: 24,
    maxWidth: 1320,
    width: '100%',
    alignSelf: 'center',
  },
  bottomBar: {
    maxHeight: 64,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bottomBarContent: {
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 4,
  },
  bottomItem: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.md,
    alignItems: 'center',
    gap: 2,
  },
  bottomItemActive: {
    backgroundColor: colors.primarySoft,
  },
  bottomDash: {
    width: 12,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.borderStrong,
    marginBottom: 2,
  },
  bottomDashActive: {
    width: 18,
    backgroundColor: colors.primaryMid,
  },
  bottomLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  bottomLabelActive: {
    color: colors.primaryMid,
    fontWeight: '700',
  },
});
