import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, ApiError, tokenStore } from '../services/api';
import { Advisor, FarmerProfile, SellerProfile, User } from '../types/api';

interface AuthContextValue {
  user: User | null;
  profile: FarmerProfile | Advisor | SellerProfile | null;
  loading: boolean;
  error: string | null;
  unreadNotifications: number;
  setUnreadNotifications: React.Dispatch<React.SetStateAction<number>>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (payload: {
    full_name: string;
    email: string;
    phone_number: string;
    password: string;
    role: string;
  }) => Promise<boolean>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  refreshNotificationCount: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  error: null,
  unreadNotifications: 0,
  setUnreadNotifications: () => {},
  login: async () => false,
  register: async () => false,
  logout: () => {},
  refreshMe: async () => {},
  refreshNotificationCount: async () => {},
  clearError: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<FarmerProfile | Advisor | SellerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const refreshNotificationCount = useCallback(async () => {
    if (!tokenStore.get()) return;
    try {
      const res = await api.notifications.list(true);
      setUnreadNotifications(res.unread_count || 0);
    } catch {
      // Ignore silent badge refresh failures
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = tokenStore.get();
    if (!token) {
      setUser(null);
      setProfile(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.auth.me();
      setUser(res.user);
      setProfile(res.profile);
      await refreshNotificationCount();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        tokenStore.clear();
        setUser(null);
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  }, [refreshNotificationCount]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email: string, password: string) => {
    setError(null);
    try {
      const res = await api.auth.login(email, password);
      tokenStore.set(res.token);
      setUser(res.user);
      await refreshMe();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign in failed');
      return false;
    }
  };

  const register = async (payload: {
    full_name: string;
    email: string;
    phone_number: string;
    password: string;
    role: string;
  }) => {
    setError(null);
    try {
      const res = await api.auth.register(payload);
      tokenStore.set(res.token);
      setUser(res.user);
      await refreshMe();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed');
      return false;
    }
  };

  const logout = () => {
    tokenStore.clear();
    setUser(null);
    setProfile(null);
    setUnreadNotifications(0);
    setError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        error,
        unreadNotifications,
        setUnreadNotifications,
        login,
        register,
        logout,
        refreshMe,
        refreshNotificationCount,
        clearError: () => setError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
