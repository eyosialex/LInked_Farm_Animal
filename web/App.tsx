import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { ToastProvider } from './src/context/ToastContext';
import { Animal } from './src/types/api';
import { AppShell } from './src/components/AppShell';
import { LoadingState } from './src/components/ui';
import { AuthScreen } from './src/screens/AuthScreen';
import { LandingScreen } from './src/screens/LandingScreen';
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

const PROTECTED_EXPLORE_ROUTES = new Set<NavRoute>([
  'marketplace',
  'advisors',
  'jobs',
  'learning',
  'ai',
  'farms',
  'animals',
  'notifications',
  'profile',
  'admin',
]);

function parsePathToRoute(pathname: string): {
  route: NavRoute;
  isAuthPath: boolean;
  authMode: 'login' | 'register';
} {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/login') {
    return { route: 'dashboard', isAuthPath: true, authMode: 'login' };
  }
  if (clean === '/register') {
    return { route: 'dashboard', isAuthPath: true, authMode: 'register' };
  }
  const match = (Object.entries(ROUTE_PATHS) as [NavRoute, string][]).find(
    ([, path]) => path === clean
  );
  return { route: match ? match[0] : 'dashboard', isAuthPath: false, authMode: 'login' };
}

function getInitialWebState(): {
  route: NavRoute;
  publicView: 'landing' | 'auth';
  authMode: 'login' | 'register';
  promptExplore: boolean;
} {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const parsed = parsePathToRoute(window.location.pathname);
    return {
      route: parsed.route,
      publicView: parsed.isAuthPath ? 'auth' : 'landing',
      authMode: parsed.authMode,
      promptExplore: !parsed.isAuthPath && PROTECTED_EXPLORE_ROUTES.has(parsed.route),
    };
  }
  return { route: 'dashboard', publicView: 'landing', authMode: 'login', promptExplore: false };
}

function RootNavigator() {
  const { user, loading } = useAuth();
  const initial = getInitialWebState();

  const [route, setRoute] = useState<NavRoute>(initial.route);
  const [publicView, setPublicView] = useState<'landing' | 'auth'>(initial.publicView);
  const [authMode, setAuthMode] = useState<'login' | 'register'>(initial.authMode);
  const [authRole, setAuthRole] = useState<string>('farmer');
  const [explorePrompted, setExplorePrompted] = useState(initial.promptExplore);
  const wasAuthenticated = useRef(Boolean(user));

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

  const openAuthPage = useCallback((mode: 'login' | 'register', role = 'farmer') => {
    setAuthMode(mode);
    setAuthRole(role);
    setPublicView('auth');
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const target = mode === 'register' ? '/register' : '/login';
      if (window.location.pathname !== target) {
        window.history.pushState(null, '', target);
      }
    }
  }, []);

  const backToLanding = useCallback(() => {
    setPublicView('landing');
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onPopState = () => {
      const parsed = parsePathToRoute(window.location.pathname);
      setRoute(parsed.route);
      if (parsed.isAuthPath) {
        setPublicView('auth');
        setAuthMode(parsed.authMode);
        setExplorePrompted(false);
      } else {
        setPublicView('landing');
        setExplorePrompted(PROTECTED_EXPLORE_ROUTES.has(parsed.route));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (user && !wasAuthenticated.current) {
      wasAuthenticated.current = true;
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const clean = window.location.pathname.replace(/\/+$/, '') || '/';
        if (clean === '/login' || clean === '/register') {
          const target = ROUTE_PATHS[user.role === 'advisor' ? 'advisors' : route] || '/';
          window.history.replaceState(null, '', target);
        }
      }
    } else if (!user && wasAuthenticated.current) {
      wasAuthenticated.current = false;
      setRoute('dashboard');
      setPublicView('landing');
      setExplorePrompted(false);
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location.pathname !== '/') {
        window.history.replaceState(null, '', '/');
      }
    }
  }, [user, route]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (!user) {
      if (publicView === 'landing') {
        document.title = 'LinkedFarm — Connected Livestock & Farm Care';
      } else {
        document.title = authMode === 'register' ? 'Create Account — LinkedFarm' : 'Sign In — LinkedFarm';
      }
    } else {
      document.title = `${ROUTE_TITLES[route]} — LinkedFarm`;
    }
  }, [user, publicView, authMode, route]);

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
        <LoadingState message="Loading LinkedFarm..." />
      </View>
    );
  }

  if (!user) {
    if (publicView === 'auth') {
      return (
        <AuthScreen
          initialMode={authMode}
          initialRole={authRole}
          onModeChange={(nextMode) => {
            setAuthMode(nextMode);
            if (Platform.OS === 'web' && typeof window !== 'undefined') {
              const target = nextMode === 'register' ? '/register' : '/login';
              if (window.location.pathname !== target) {
                window.history.replaceState(null, '', target);
              }
            }
          }}
          onBackToLanding={backToLanding}
          initialExplorePrompt={explorePrompted}
          onClearExplorePrompt={() => {
            setExplorePrompted(false);
            setRoute('dashboard');
          }}
        />
      );
    }

    return (
      <LandingScreen
        onGoToAuth={openAuthPage}
        initialExplorePrompt={explorePrompted}
        onClearExplorePrompt={() => {
          setExplorePrompted(false);
          setRoute('dashboard');
          if (
            Platform.OS === 'web' &&
            typeof window !== 'undefined' &&
            window.location.pathname !== '/'
          ) {
            window.history.replaceState(null, '', '/');
          }
        }}
      />
    );
  }

  const requireAuth = () => {
    openAuthPage('login');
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
