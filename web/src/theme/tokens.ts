import { Platform, ViewStyle } from 'react-native';

export const colors = {
  primary: '#1B5E20',
  primaryMid: '#2E7D32',
  primaryLight: '#43A047',
  primarySoft: '#E8F5E9',
  primaryTint: '#F1F8F2',

  accent: '#F59E0B',
  accentDark: '#B45309',
  accentSoft: '#FEF3C7',

  bg: '#F4F7F5',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAF9',
  border: '#E1E8E4',
  borderStrong: '#CBD7D0',

  text: '#0F1F14',
  textSecondary: '#4B6153',
  textMuted: '#73877B',

  success: '#166534',
  successSoft: '#DCFCE7',
  warning: '#92400E',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  info: '#1E40AF',
  infoSoft: '#DBEAFE',

  sidebarBg: '#0F2417',
  sidebarHover: '#1A3A26',
  sidebarActive: '#2E7D32',
  sidebarText: '#D5E5DA',
  sidebarMuted: '#88A693',
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const cardShadow: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 2px 10px rgba(15, 31, 20, 0.05)',
      } as unknown as ViewStyle)
    : {
        shadowColor: '#0F1F14',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
      };

export const elevatedShadow: ViewStyle =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 10px 30px rgba(15, 31, 20, 0.12)',
      } as unknown as ViewStyle)
    : {
        shadowColor: '#0F1F14',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
        elevation: 6,
      };

export function getStatusStyle(status?: string | null) {
  const s = (status || '').toLowerCase();
  if (['active', 'confirmed', 'completed', 'delivered', 'hired', 'open', 'low', '1', 'true'].includes(s)) {
    return { bg: colors.successSoft, fg: colors.success };
  }
  if (['pending', 'in_progress', 'shipped', 'reviewed', 'shortlisted', 'medium', 'started', 'pregnant'].includes(s)) {
    return { bg: colors.warningSoft, fg: colors.warning };
  }
  if (['cancelled', 'rejected', 'closed', 'sick', 'deceased', 'high', '0', 'false'].includes(s)) {
    return { bg: colors.dangerSoft, fg: colors.danger };
  }
  return { bg: colors.infoSoft, fg: colors.info };
}
