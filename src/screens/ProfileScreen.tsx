import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpacing } from '../components/FloatingTabBar';
import {
  MAX_RADIUS_KM,
  MIN_RADIUS_KM,
  usePreferences,
} from '../context/PreferencesContext';
import { colors, radii, spacing, typography } from '../theme';

/**
 * Profile screen — account & preferences page.
 *
 * Structure:
 *   - Screen overline title
 *   - Identity card (monogram avatar, name, handle, tier pill)
 *   - Metric strip (Bookings · Reviews · Saved)
 *   - Search-radius card — the primary interactive control here: adjusts
 *     the km radius that Explore uses to trim its list of pros.
 *   - Grouped menu sections (Account / Preferences / Support & legal)
 *   - Sign-out button
 */

const MOCK_USER = {
  name: 'Deepom Chowdhury',
  handle: '@deepom.c',
  tier: 'Premium member',
  memberSince: 2023,
  metrics: {
    bookings: 4,
    reviews: 12,
    saved: 6,
  },
};

const MENU: Array<{
  key: string;
  title: string;
  items: Array<{ key: string; label: string; caption?: string }>;
}> = [
  {
    key: 'account',
    title: 'Account',
    items: [
      { key: 'personal', label: 'Personal details', caption: 'Name, email, phone' },
      { key: 'payment', label: 'Payment methods', caption: 'Visa · 4242' },
      { key: 'addresses', label: 'Saved addresses', caption: '2 addresses' },
    ],
  },
  {
    key: 'preferences',
    title: 'Preferences',
    items: [
      { key: 'notifications', label: 'Notifications', caption: 'Push, email, SMS' },
      { key: 'appearance', label: 'Appearance', caption: 'System default' },
      { key: 'language', label: 'Language', caption: 'English (UK)' },
    ],
  },
  {
    key: 'support',
    title: 'Support & legal',
    items: [
      { key: 'help', label: 'Help centre' },
      { key: 'contact', label: 'Contact us' },
      { key: 'terms', label: 'Terms of service' },
      { key: 'privacy', label: 'Privacy policy' },
    ],
  },
];

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const tabBarSpacing = useTabBarSpacing();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarSpacing }}
      >
        <View style={styles.screenHeader}>
          <Text style={styles.overline}>Account</Text>
          <Text style={styles.screenTitle}>Profile</Text>
        </View>

        {/* Identity card */}
        <View style={styles.identityCard}>
          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>DC</Text>
            </View>
            <View style={styles.identityText}>
              <Text style={styles.name}>{MOCK_USER.name}</Text>
              <Text style={styles.handle}>{MOCK_USER.handle}</Text>
            </View>
            <View style={styles.tierPill}>
              <View style={styles.tierDot} />
              <Text style={styles.tierText}>{MOCK_USER.tier}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.metricRow}>
            <Metric label="Bookings" value={String(MOCK_USER.metrics.bookings)} />
            <MetricDivider />
            <Metric label="Reviews" value={String(MOCK_USER.metrics.reviews)} />
            <MetricDivider />
            <Metric label="Saved" value={String(MOCK_USER.metrics.saved)} />
          </View>
        </View>

        {/* Search radius control */}
        <Text style={[styles.overline, styles.sectionOverline]}>
          Search radius
        </Text>
        <SearchRadiusCard />

        {/* Menu sections */}
        {MENU.map(section => (
          <View key={section.key}>
            <Text style={[styles.overline, styles.sectionOverline]}>
              {section.title}
            </Text>
            <View style={styles.card}>
              {section.items.map((item, idx) => (
                <MenuRow
                  key={item.key}
                  label={item.label}
                  caption={item.caption}
                  isLast={idx === section.items.length - 1}
                />
              ))}
            </View>
          </View>
        ))}

        {/* Sign out */}
        <Pressable
          style={({ pressed }) => [
            styles.signOut,
            pressed && styles.signOutPressed,
          ]}
          accessibilityRole="button"
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>

        <Text style={styles.buildFootnote}>
          Neighbourly · v0.0.1 · Member since {MOCK_USER.memberSince}
        </Text>
      </ScrollView>
    </View>
  );
}

/**
 * SearchRadiusCard — big value + stepper. Feeds the global preferences
 * context; every Explore screen re-filters on the fly when this changes.
 */
function SearchRadiusCard() {
  const {
    searchRadiusKm,
    incrementRadius,
    decrementRadius,
  } = usePreferences();

  const atMin = searchRadiusKm <= MIN_RADIUS_KM;
  const atMax = searchRadiusKm >= MAX_RADIUS_KM;

  const progress =
    (searchRadiusKm - MIN_RADIUS_KM) / (MAX_RADIUS_KM - MIN_RADIUS_KM);
  const clampedProgress = Math.max(0, Math.min(1, progress));

  return (
    <View style={styles.radiusCard}>
      <View style={styles.radiusHeaderRow}>
        <Text style={styles.radiusLabel}>Show pros within</Text>
        <Text style={styles.radiusHint}>
          {formatKm(MIN_RADIUS_KM)}–{formatKm(MAX_RADIUS_KM)} km
        </Text>
      </View>

      <View style={styles.radiusStepperRow}>
        <StepperButton
          symbol="−"
          disabled={atMin}
          onPress={decrementRadius}
          accessibilityLabel="Decrease search radius"
        />

        <View style={styles.radiusValueWrap}>
          <Text style={styles.radiusValue}>{formatKm(searchRadiusKm)}</Text>
          <Text style={styles.radiusUnit}>km</Text>
        </View>

        <StepperButton
          symbol="+"
          disabled={atMax}
          onPress={incrementRadius}
          accessibilityLabel="Increase search radius"
        />
      </View>

      {/* Progress bar showing where in the range the radius sits. */}
      <View style={styles.radiusBarTrack}>
        <View
          style={[styles.radiusBarFill, { flex: clampedProgress }]}
        />
        <View style={{ flex: 1 - clampedProgress }} />
      </View>

      <View style={styles.radiusScaleRow}>
        <Text style={styles.radiusScaleLabel}>Closer</Text>
        <Text style={styles.radiusScaleLabel}>Farther</Text>
      </View>
    </View>
  );
}

type StepperProps = Readonly<{
  symbol: string;
  onPress: () => void;
  disabled: boolean;
  accessibilityLabel: string;
}>;
function StepperButton({
  symbol,
  onPress,
  disabled,
  accessibilityLabel,
}: StepperProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.stepperButton,
        disabled && styles.stepperButtonDisabled,
        pressed && !disabled && styles.stepperButtonPressed,
      ]}
      hitSlop={12}
    >
      <Text
        style={[
          styles.stepperSymbol,
          disabled && styles.stepperSymbolDisabled,
        ]}
      >
        {symbol}
      </Text>
    </Pressable>
  );
}

type MetricProps = Readonly<{ label: string; value: string }>;
function Metric({ label, value }: MetricProps) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}
function MetricDivider() {
  return <View style={styles.metricDivider} />;
}

type MenuRowProps = Readonly<{
  label: string;
  caption?: string;
  isLast: boolean;
}>;
function MenuRow({ label, caption, isLast }: MenuRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.menuRow,
        !isLast && styles.menuRowBordered,
        pressed && styles.menuRowPressed,
      ]}
      accessibilityRole="button"
    >
      <View style={styles.menuRowText}>
        <Text style={styles.menuLabel}>{label}</Text>
        {caption ? <Text style={styles.menuCaption}>{caption}</Text> : null}
      </View>
      <Text style={styles.menuChevron}>›</Text>
    </Pressable>
  );
}

function formatKm(km: number): string {
  return Number.isInteger(km) ? String(km) : km.toFixed(1);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  overline: {
    ...typography.overline,
  },
  screenTitle: {
    ...typography.display,
    marginTop: spacing.xs,
  },
  sectionOverline: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },

  identityCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: colors.textInverse,
  },
  identityText: {
    flex: 1,
    marginLeft: spacing.md,
  },
  name: {
    ...typography.title,
  },
  handle: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textMuted,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
    gap: 6,
  },
  tierDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.warning,
  },
  tierText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: colors.textPrimary,
    textTransform: 'uppercase',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  metric: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  metricValue: {
    marginTop: 2,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  metricDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },

  radiusCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  radiusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  radiusLabel: {
    ...typography.h3,
  },
  radiusHint: {
    fontSize: 11,
    color: colors.textMuted,
    letterSpacing: 0.3,
  },
  radiusStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  radiusValueWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 4,
  },
  radiusValue: {
    fontSize: 48,
    fontWeight: '800',
    letterSpacing: -1.2,
    color: colors.textPrimary,
  },
  radiusUnit: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  stepperButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonPressed: {
    opacity: 0.8,
  },
  stepperButtonDisabled: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  stepperSymbol: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '700',
    color: colors.textInverse,
    marginTop: -2,
  },
  stepperSymbolDisabled: {
    color: colors.textMuted,
  },
  radiusBarTrack: {
    height: 4,
    borderRadius: 2,
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  radiusBarFill: {
    backgroundColor: colors.ink,
  },
  radiusScaleRow: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  radiusScaleLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },

  card: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  menuRowBordered: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  menuRowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  menuRowText: {
    flex: 1,
  },
  menuLabel: {
    ...typography.h3,
  },
  menuCaption: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textMuted,
  },
  menuChevron: {
    fontSize: 20,
    color: colors.textMuted,
  },

  signOut: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  signOutPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.danger,
    letterSpacing: 0.3,
  },
  buildFootnote: {
    textAlign: 'center',
    marginTop: spacing.lg,
    fontSize: 10,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
});
