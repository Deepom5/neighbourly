import React, { useCallback } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePreferences } from '../context/PreferencesContext';
import { useLocation } from '../hooks/useLocation';
import { KNOWN_ORIGINS, type KnownOrigin } from '../native/geo';
import { colors, radii, shadows, spacing, typography } from '../theme';

/**
 * Bottom-sheet picker opened from `LocationHeader`.
 *
 * Two ways to change your location:
 *   • "Use my current location" — clears any manual override and asks the
 *     native bridge for a fresh GPS fix.
 *   • Tap a preset city — writes to `PreferencesContext.manualCoords` so
 *     the whole app renders as if the user were there. Handy for the demo
 *     since we don't ship a real reverse-geocode.
 *
 * Rendered inside a plain RN `Modal` (transparent + slide) rather than a
 * `BottomSheetModal` so the app stays dependency-free.
 */

type Props = Readonly<{
  visible: boolean;
  onClose: () => void;
}>;

export function LocationSheet({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const location = useLocation();
  const { manualCoords, setManualCoords } = usePreferences();

  const handleUseCurrent = useCallback(async () => {
    setManualCoords(null);
    await location.refresh();
    onClose();
  }, [location, onClose, setManualCoords]);

  const handlePreset = useCallback(
    (origin: KnownOrigin) => {
      setManualCoords({
        latitude: origin.latitude,
        longitude: origin.longitude,
      });
      onClose();
    },
    [onClose, setManualCoords],
  );

  const isPresetActive = (origin: KnownOrigin): boolean => {
    if (!manualCoords) return false;
    return (
      Math.abs(manualCoords.latitude - origin.latitude) < 1e-4 &&
      Math.abs(manualCoords.longitude - origin.longitude) < 1e-4
    );
  };

  const detectedCoords = location.coords;

  const currentSubtitle = (() => {
    if (location.loading) return 'Fetching a fresh GPS fix…';
    if (detectedCoords) {
      return `${detectedCoords.latitude.toFixed(4)}°, ${detectedCoords.longitude.toFixed(4)}° · ±${Math.round(detectedCoords.accuracy)} m`;
    }
    return location.error ?? 'Tap to try again';
  })();

  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      animationType="slide"
      transparent
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View />
      </Pressable>

      <View
        style={[
          styles.sheet,
          { paddingBottom: Math.max(insets.bottom, spacing.lg) },
        ]}
      >
        <View style={styles.grabber} />

        <View style={styles.headerRow}>
          <Text style={styles.title}>Set your location</Text>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={handleUseCurrent}
          style={({ pressed }) => [
            styles.currentRow,
            pressed && styles.pressed,
          ]}
          accessibilityRole="button"
          disabled={location.loading}
        >
          <View style={styles.currentIcon}>
            {location.loading ? (
              <ActivityIndicator size="small" color={colors.textInverse} />
            ) : (
              <Text style={styles.currentIconGlyph}>◎</Text>
            )}
          </View>
          <View style={styles.currentText}>
            <Text style={styles.currentTitle}>Use my current location</Text>
            <Text style={styles.currentSubtitle} numberOfLines={1}>
              {currentSubtitle}
            </Text>
          </View>
        </Pressable>

        <View style={styles.divider} />

        <Text style={styles.sectionOverline}>Or pick a city</Text>

        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.presetList}
        >
          {KNOWN_ORIGINS.map(origin => {
            const active = isPresetActive(origin);
            return (
              <Pressable
                key={`${origin.city}-${origin.neighbourhood}`}
                onPress={() => handlePreset(origin)}
                style={({ pressed }) => [
                  styles.presetRow,
                  active && styles.presetRowActive,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <View style={styles.presetMonogram}>
                  <Text style={styles.presetMonogramText}>
                    {origin.city[0]}
                  </Text>
                </View>
                <View style={styles.presetText}>
                  <Text style={styles.presetTitle}>
                    {origin.neighbourhood}, {origin.city}
                  </Text>
                  <Text style={styles.presetSubtitle}>{origin.region}</Text>
                </View>
                {active ? <Text style={styles.presetCheck}>✓</Text> : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10,10,10,0.35)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    ...shadows.soft,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.title,
  },
  closeText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceMuted,
  },
  currentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  currentIconGlyph: {
    color: colors.textInverse,
    fontSize: 20,
    fontWeight: '700',
  },
  currentText: {
    flex: 1,
  },
  currentTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  currentSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.lg,
  },
  sectionOverline: {
    ...typography.overline,
    marginBottom: spacing.sm,
  },
  presetList: {
    paddingBottom: spacing.sm,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
  },
  presetRowActive: {
    borderColor: colors.ink,
    backgroundColor: colors.accentSoft,
  },
  presetMonogram: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  presetMonogramText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  presetText: {
    flex: 1,
  },
  presetTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  presetSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
  },
  presetCheck: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.ink,
    marginLeft: spacing.sm,
  },
  pressed: {
    opacity: 0.7,
  },
});
