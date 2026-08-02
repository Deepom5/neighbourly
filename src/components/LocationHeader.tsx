import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useLocation } from '../hooks/useLocation';
import { usePreferences } from '../context/PreferencesContext';
import { labelForCoordinates } from '../native/geo';
import { colors, radii, spacing, typography } from '../theme';
import { LocationSheet } from './LocationSheet';

/**
 * Compact location strip inspired by delivery apps (Zomato / Swiggy).
 *
 * Layout, left → right:
 *   • Pin glyph
 *   • "Delivering to" overline + address line + chevron  ← opens LocationSheet
 *   • Search-radius pill                                  ← informational
 *   • Round monogram avatar                               ← optional profile action
 *
 * The pin doubles as a busy indicator while `useLocation` is resolving.
 * We deliberately show a friendly city name (via `labelForCoordinates`)
 * rather than raw coordinates; the sheet exposes the raw fix as well as a
 * set of preset cities the demo can switch between.
 */

type Props = Readonly<{
  onProfilePress?: () => void;
  onAddressPress?: () => void;
}>;

export function LocationHeader({ onProfilePress, onAddressPress }: Props) {
  const location = useLocation();
  const { searchRadiusKm, manualCoords } = usePreferences();
  const [sheetOpen, setSheetOpen] = useState(false);

  // Manual override wins so the demo can jump between the anchor cities.
  const activeCoords = manualCoords ?? location.coords;

  const label = useMemo(() => {
    if (location.loading && !activeCoords) {
      return { primary: 'Detecting location…', secondary: 'Please wait' };
    }
    if (!activeCoords) {
      return {
        primary: 'Location unavailable',
        secondary: location.error ?? 'Tap to retry',
      };
    }
    const place = labelForCoordinates(activeCoords);
    return {
      primary: `${place.neighbourhood}, ${place.city}`,
      secondary: manualCoords
        ? 'Manual · tap to change'
        : place.region || 'Tap to change',
    };
  }, [location.loading, location.error, activeCoords, manualCoords]);

  const handleAddressPress = onAddressPress ?? (() => setSheetOpen(true));

  return (
    <>
      <View style={styles.container}>
      <Pressable
        onPress={handleAddressPress}
        style={({ pressed }) => [
          styles.addressBlock,
          pressed && styles.addressBlockPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Deliver to ${label.primary}. Tap to change.`}
      >
        <View style={styles.pinWrap}>
          <View style={styles.pinBody}>
            <View style={styles.pinHole} />
          </View>
          <View style={styles.pinStem} />
        </View>

        <View style={styles.addressText}>
          <View style={styles.tierRow}>
            <Text style={styles.tierLabel}>Delivering to</Text>
            <Text style={styles.chevron}>▾</Text>
          </View>
          <Text style={styles.primary} numberOfLines={1}>
            {label.primary}
          </Text>
          <Text style={styles.secondary} numberOfLines={1}>
            {label.secondary}
          </Text>
        </View>
      </Pressable>

      <View style={styles.rightBlock}>
        <View style={styles.radiusPill}>
          <Text style={styles.radiusValue}>{formatKm(searchRadiusKm)}</Text>
          <Text style={styles.radiusUnit}>km</Text>
        </View>

        {onProfilePress ? (
          <Pressable
            onPress={onProfilePress}
            style={({ pressed }) => [
              styles.avatar,
              pressed && styles.avatarPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            <Text style={styles.avatarText}>DC</Text>
          </Pressable>
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>DC</Text>
          </View>
        )}
      </View>
    </View>

      <LocationSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
      />
    </>
  );
}

function formatKm(km: number): string {
  if (Number.isInteger(km)) return String(km);
  return km.toFixed(1);
}

const AVATAR_SIZE = 36;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
  },
  addressBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.md,
    paddingVertical: 4,
  },
  addressBlockPressed: {
    opacity: 0.7,
  },
  pinWrap: {
    width: 22,
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  pinBody: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinHole: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surface,
  },
  pinStem: {
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.ink,
    marginTop: -1,
  },
  addressText: {
    flex: 1,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tierLabel: {
    ...typography.overline,
    fontSize: 9,
  },
  chevron: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: -1,
  },
  primary: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: colors.textPrimary,
    marginTop: 1,
  },
  secondary: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },

  rightBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginLeft: spacing.sm,
  },
  radiusPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    gap: 2,
  },
  radiusValue: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: -0.1,
    color: colors.textPrimary,
  },
  radiusUnit: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },

  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPressed: {
    opacity: 0.8,
  },
  avatarText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: colors.textInverse,
  },
});
