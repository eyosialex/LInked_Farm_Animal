import React, { useEffect, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';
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

function RootNavigator() {
  const { user, loading } = useAuth();

  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [guestBrowsing, setGuestBrowsing] = useState(false);

  const [pendingAiQuestion, setPendingAiQuestion] = useState<string | null>(null);
  const [pendingAiAnimalId, setPendingAiAnimalId] = useState<number | null>(null);

  useEffect(() => {
    if (user?.role === 'advisor') {
      if (
        route !== 'advisors' &&
        route !== 'jobs' &&
        route !== 'learning' &&
        route !== 'notifications' &&
        route !== 'profile'
      ) {
        setRoute('advisors');
      }
    }
  }, [user, route]);

  const handleAskAiQuick = (question: string) => {
    setPendingAiQuestion(question);
    setRoute('ai');
  };

  const handleAskAiAboutAnimal = (animal: Animal) => {
    setPendingAiAnimalId(animal.id);
    setPendingAiQuestion(
      `Please give me general health and feeding tips for my ${animal.species}${
        animal.breed ? ` (${animal.breed})` : ''
      } named ${animal.name || animal.tag_id || `#${animal.id}`}.`
    );
    setRoute('ai');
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
          setRoute('marketplace');
        }}
      />
    );
  }

  const requireAuth = () => {
    setGuestBrowsing(false);
  };

  return (
    <AppShell route={route} onNavigate={setRoute} onOpenAuth={requireAuth}>
      {route === 'dashboard' ? (
        <DashboardScreen onNavigate={setRoute} onAskAiQuick={handleAskAiQuick} />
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
          onGoToAdvisors={() => setRoute('advisors')}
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
