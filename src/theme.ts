/**
 * Neighbourly design tokens.
 *
 * Editorial / enterprise-leaning palette: near-black ink, a single deep-navy
 * accent used sparingly, and muted per-category tints. Cards rely on
 * hairline borders and one restrained shadow language instead of colour to
 * establish hierarchy — the visual grammar of Stripe / Linear / brokerage
 * dashboards rather than a consumer marketplace.
 */

import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  // Surfaces
  background: '#F7F7F5', // warm off-white
  surface: '#FFFFFF',
  surfaceMuted: '#F1F1EE',
  surfaceInverse: '#0A0A0A', // used for the single "hero" tile

  // Text
  textPrimary: '#0A0A0A',
  textSecondary: '#3F3F46',
  textMuted: '#71717A',
  textInverse: '#FAFAF9',
  textInverseMuted: 'rgba(250,250,249,0.72)',

  // Brand — single restrained accent
  ink: '#0A0A0A', // primary CTA / selected chip
  accent: '#1E3A8A', // deep navy, used sparingly for links and emphasis
  accentSoft: '#EEF2FF',

  // Feedback
  success: '#166534',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',

  // Neutrals
  border: '#E4E4E7',
  borderStrong: '#D4D4D8',
  divider: '#EDEDEA',

  // Ratings — kept desaturated
  ratingBg: '#F4F4F0',
  ratingText: '#0A0A0A',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  pill: 999,
} as const;

export const typography = {
  display: {
    fontSize: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
    color: colors.textPrimary,
  },
  title: {
    fontSize: 20,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  h3: {
    fontSize: 16,
    fontWeight: '600' as const,
    letterSpacing: -0.1,
    color: colors.textPrimary,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: colors.textSecondary,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: colors.textMuted,
  },
  overline: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.textMuted,
    letterSpacing: 1.4,
    textTransform: 'uppercase' as const,
  },
  mono: {
    fontSize: 11,
    fontWeight: '700' as const,
    letterSpacing: 0.8,
    color: colors.textPrimary,
  },
} as const;

/**
 * Single, understated shadow — used only where a card needs to lift off the
 * background (e.g. the metrics strip). Category tiles and service rows use
 * hairline borders instead to keep the look editorial.
 */
export const shadows: Record<'soft', ViewStyle> = {
  soft: Platform.select({
    ios: {
      shadowColor: '#0A0A0A',
      shadowOpacity: 0.04,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
    android: { elevation: 1 },
    default: {},
  }) as ViewStyle,
};
