import React, { createContext, useCallback, useContext, useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, elevatedShadow, radii } from '../theme/tokens';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue>({ showToast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <View style={styles.container} pointerEvents="box-none">
        {toasts.map((t) => {
          const bg =
            t.kind === 'success'
              ? colors.primary
              : t.kind === 'error'
                ? colors.danger
                : colors.sidebarBg;
          const icon =
            t.kind === 'success'
              ? 'checkmark-circle'
              : t.kind === 'error'
                ? 'alert-circle'
                : 'information-circle';
          return (
            <Pressable
              key={t.id}
              onPress={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              style={[styles.toast, { backgroundColor: bg }]}
            >
              <Ionicons name={icon} size={18} color="#FFFFFF" />
              <Text style={styles.text}>{t.message}</Text>
            </Pressable>
          );
        })}
      </View>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    zIndex: 9999,
    gap: 8,
    maxWidth: 380,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radii.md,
    ...elevatedShadow,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
});
