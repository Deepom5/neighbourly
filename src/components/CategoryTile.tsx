import React, { memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '../theme';
import type { ServiceCategory } from '../types/Service';

/**
 * Editorial category tile.
 *
 * Uniform white surface with a hairline border. A two-letter monogram sits
 * inside a subtle bordered bubble; the category's accent colour is present
 * only as a single dot in the top-right corner, so the grid reads as
 * information-dense rather than colour-noisy.
 *
 * The `featured` variant (used for "All Services") is the ONE bold element
 * on the page — near-black surface, inverse type, no border — and is what
 * pulls the eye first without needing gradients or drop-shadows.
 */

type TileValue = ServiceCategory | 'all';

type Props = Readonly<{
  value: TileValue;
  title: string;
  tagline: string;
  monogram: string;
  accent: string;
  count: number;
  featured?: boolean;
  onPress: (value: TileValue) => void;
}>;

function CategoryTileComponent({
  value,
  title,
  tagline,
  monogram,
  accent,
  count,
  featured = false,
  onPress,
}: Props) {
  const handlePress = useCallback(() => onPress(value), [onPress, value]);

  if (featured) {
    return (
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${count} services available.`}
        style={({ pressed }) => [
          styles.featured,
          pressed && styles.pressedInverse,
        ]}
      >
        <View style={styles.featuredLeft}>
          <View style={styles.featuredMonogram}>
            <Text style={styles.featuredMonogramText}>{monogram}</Text>
          </View>
          <View style={styles.featuredText}>
            <Text style={styles.featuredTitle}>{title}</Text>
            <Text style={styles.featuredTagline}>{tagline}</Text>
          </View>
        </View>
        <View style={styles.featuredCount}>
          <Text style={styles.featuredCountValue}>{count}</Text>
          <Text style={styles.featuredCountLabel}>services</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${count} services available.`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.tileHeaderRow}>
        <View style={styles.monogram}>
          <Text style={styles.monogramText}>{monogram}</Text>
        </View>
        <View style={[styles.accentDot, { backgroundColor: accent }]} />
      </View>

      <View style={styles.textBlock}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.tagline} numberOfLines={2}>
          {tagline}
        </Text>
      </View>

      <View style={styles.footerRow}>
        <Text style={styles.countText}>{count} services</Text>
        <Text style={styles.arrow}>›</Text>
      </View>
    </Pressable>
  );
}

export const CategoryTile = memo(CategoryTileComponent);

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 168,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    justifyContent: 'space-between',
  },
  pressed: {
    backgroundColor: colors.surfaceMuted,
  },
  pressedInverse: {
    opacity: 0.9,
  },
  tileHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  monogram: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramText: {
    ...typography.mono,
    fontSize: 12,
  },
  accentDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  textBlock: {
    marginTop: spacing.md,
  },
  title: {
    ...typography.h3,
    marginBottom: 2,
  },
  tagline: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 16,
  },
  footerRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  arrow: {
    fontSize: 18,
    lineHeight: 18,
    color: colors.textMuted,
  },

  // Featured variant
  featured: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceInverse,
  },
  featuredLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  featuredMonogram: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(250,250,249,0.14)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredMonogramText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.textInverse,
  },
  featuredText: {
    marginLeft: spacing.lg,
    flex: 1,
  },
  featuredTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.textInverse,
  },
  featuredTagline: {
    fontSize: 12,
    marginTop: 2,
    color: colors.textInverseMuted,
  },
  featuredCount: {
    alignItems: 'flex-end',
    marginLeft: spacing.md,
  },
  featuredCountValue: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textInverse,
    letterSpacing: -0.4,
  },
  featuredCountLabel: {
    fontSize: 11,
    color: colors.textInverseMuted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
