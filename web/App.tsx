import React, { useCallback, useEffect, useState } from 'react';
import { Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { ToastProvider } from './src/context/ToastContext';
import { Animal } from './src/types/api';
import { AppShell } from './src/components/AppShell';
import { LoadingState } from './src/components/ui';
import { AuthScreen } from './src/screens/AuthScreen';
import { DashboardScreen, NavRoute } from './src/screens/DashboardScreen';
import { FarmsAnimalsScreen } from './src/screens/FarmsAnimalsScreen';
import { AiAdvisorScreen } from './src/screens/AiAdvisorScreen';
import { AdvisorsScreen } from './src/screens/AdvisorsScreen';
import { MarketplaceScreen } from './src/screens/MarketplaceScreen';
import { JobsScreen } from './src/screens/JobsScreen';
import { LearningScreen } from './src/screens/LearningScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { AdminScreen } from './src/screens/AdminScreen';
import { colors } from './src/theme/tokens';

const ROUTE_PATHS: Record<NavRoute, string> = {
  dashboard: '/',
  farms: '/farms',
  animals: '/animals',
  ai: '/ai',
  advisors: '/advisors',
  marketplace: '/marketplace',
  jobs: '/jobs',
  learning: '/learning',
  notifications: '/notifications',
  profile: '/profile',
  admin: '/admin',
};

const ROUTE_TITLES: Record<NavRoute, string> = {
  dashboard: 'Home',
  farms: 'My Farms',
  animals: 'My Animals',
  ai: 'AI Farm Assistant',
  advisors: 'Vets & Advisors',
  marketplace: 'Marketplace',
  jobs: 'Farm Jobs',
  learning: 'Learning',
  notifications: 'Notifications',
  profile: 'Account',
  admin: 'Admin Console',
};

const PUBLIC_GUEST_ROUTES = new Set<NavRoute>([
  'marketplace',
  'advisors',
  'jobs',
  'learning',
  'ai',
]);

function parsePathToRoute(pathname: string): { route: NavRoute; isAuthPath: boolean } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/login' || clean === '/register') {
    return { route: 'dashboard', isAuthPath: true };
  }
  const match = (Object.entries(ROUTE_PATHS) as [NavRoute, string][]).find(
    ([, path]) => path === clean
  );
  return { route: match ? match[0] : 'dashboard', isAuthPath: false };
}

function getInitialWebState(): { route: NavRoute; guest: boolean } {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const parsed = parsePathToRoute(window.location.pathname);
    return {
      route: parsed.route,
      guest: !parsed.isAuthPath && PUBLIC_GUEST_ROUTES.has(parsed.route),
    };
  }
  return { route: 'dashboard', guest: false };
}

function RootNavigator() {
  const { user, loading } = useAuth();
  const initial = getInitialWebState();

  const [route, setRoute] = useState<NavRoute>(initial.route);
  const [guestBrowsing, setGuestBrowsing] = useState(initial.guest);

  const [pendingAiQuestion, setPendingAiQuestion] = useState<string | null>(null);
  const [pendingAiAnimalId, setPendingAiAnimalId] = useState<number | null>(null);

  const navigate = useCallback((nextRoute: NavRoute, replace = false) => {
    setRoute(nextRoute);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const targetPath = ROUTE_PATHS[nextRoute] || '/';
      if (window.location.pathname !== targetPath) {
        if (replace) {
          window.history.replaceState(null, '', targetPath);
        } else {
          window.history.pushState(null, '', targetPath);
        }
      }
    }
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onPopState = () => {
      const parsed = parsePathToRoute(window.location.pathname);
      setRoute(parsed.route);
      if (parsed.isAuthPath) {
        setGuestBrowsing(false);
      } else if (PUBLIC_GUEST_ROUTES.has(parsed.route)) {
        setGuestBrowsing(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (!user && !guestBrowsing) {
      document.title = 'Sign In — Animal Farm';
    } else {
      document.title = `${ROUTE_TITLES[route]} — Animal Farm`;
    }
  }, [user, guestBrowsing, route]);

  useEffect(() => {
    if (user?.role === 'advisor') {
      if (
        route !== 'advisors' &&
        route !== 'jobs' &&
        route !== 'learning' &&
        route !== 'notifications' &&
        route !== 'profile'
      ) {
        navigate('advisors', true);
      }
    }
  }, [user, route, navigate]);

  const handleAskAiQuick = (question: string) => {
    setPendingAiQuestion(question);
    navigate('ai');
  };

  const handleAskAiAboutAnimal = (animal: Animal) => {
    setPendingAiAnimalId(animal.id);
    setPendingAiQuestion(
      `Please give me general health and feeding tips for my ${animal.species}${
        animal.breed ? ` (${animal.breed})` : ''
      } named ${animal.name || animal.tag_id || `#${animal.id}`}.`
    );
    navigate('ai');
  };

  if (loading) {
    return (
      <View style={styles.bootWrap}>
        <LoadingState message="Loading Animal Farm..." />
      </View>
    );
  }

  if (!user && !guestBrowsing) {
    return (
      <AuthScreen
        onBrowsePublic={() => {
          setGuestBrowsing(true);
          navigate('marketplace');
        }}
      />
    );
  }

  const requireAuth = () => {
    setGuestBrowsing(false);
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.history.pushState(null, '', '/login');
    }
  };

  return (
    <AppShell route={route} onNavigate={navigate} onOpenAuth={requireAuth}>
      {route === 'dashboard' ? (
        <DashboardScreen onNavigate={navigate} onAskAiQuick={handleAskAiQuick} />
      ) : route === 'farms' ? (
        <FarmsAnimalsScreen
          initialSection="farms"
          onAskAiAboutAnimal={handleAskAiAboutAnimal}
        />
      ) : route === 'animals' ? (
        <FarmsAnimalsScreen
          initialSection="animals"
          onAskAiAboutAnimal={handleAskAiAboutAnimal}
        />
      ) : route === 'ai' ? (
        <AiAdvisorScreen
          initialQuestion={pendingAiQuestion}
          initialAnimalId={pendingAiAnimalId}
          onClearInitial={() => setPendingAiQuestion(null)}
          onGoToAdvisors={() => navigate('advisors')}
          onRequireAuth={requireAuth}
        />
      ) : route === 'advisors' ? (
        <AdvisorsScreen onRequireAuth={requireAuth} />
      ) : route === 'marketplace' ? (
        <MarketplaceScreen onRequireAuth={requireAuth} />
      ) : route === 'jobs' ? (
        <JobsScreen onRequireAuth={requireAuth} />
      ) : route === 'learning' ? (
        <LearningScreen />
      ) : route === 'notifications' ? (
        <NotificationsScreen onRequireAuth={requireAuth} />
      ) : route === 'admin' ? (
        <AdminScreen />
      ) : (
        <ProfileScreen onRequireAuth={requireAuth} />
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <RootNavigator />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  bootWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
});
