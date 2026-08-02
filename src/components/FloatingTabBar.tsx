import React, { memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, shadows, spacing } from '../theme';

/**
 * Floating pill-style bottom tab bar.
 *
 * Sits over the content with a hairline-bordered white surface and one
 * `shadows.soft` elevation. The active tab is highlighted with an ink pill
 * so the whole bar reads as one interactive element rather than a heavy
 * chrome. Icons are drawn purely with View primitives — no icon-font or SVG
 * dependency required.
 */

export type TabKey = 'explore' | 'profile';

interface TabDef {
  key: TabKey;
  label: string;
}

const TABS: TabDef[] = [
  { key: 'explore', label: 'Explore' },
  { key: 'profile', label: 'Profile' },
];

export const TAB_BAR_HEIGHT = 60;
const TAB_BAR_MARGIN = 12;
const TAB_BAR_SIDE_MARGIN = 16;

/**
 * Hook that returns the padding a scrollable screen needs at its bottom so
 * the last row doesn't disappear under the floating bar. Screens should
 * spread this into their FlatList / ScrollView `contentContainerStyle`.
 */
export function useTabBarSpacing(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom + TAB_BAR_MARGIN + TAB_BAR_HEIGHT + spacing.md;
}

type Props = Readonly<{
  active: TabKey;
  onSelect: (tab: TabKey) => void;
}>;

function FloatingTabBarComponent({ active, onSelect }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        { bottom: insets.bottom + TAB_BAR_MARGIN },
      ]}
    >
      <View style={styles.bar}>
        {TABS.map(tab => (
          <TabItem
            key={tab.key}
            def={tab}
            isActive={active === tab.key}
            onSelect={onSelect}
          />
        ))}
      </View>
    </View>
  );
}

type TabItemProps = Readonly<{
  def: TabDef;
  isActive: boolean;
  onSelect: (tab: TabKey) => void;
}>;

const TabItem = memo(function TabItem({ def, isActive, onSelect }: TabItemProps) {
  const handlePress = useCallback(() => onSelect(def.key), [def.key, onSelect]);
  const tint = isActive ? colors.textInverse : colors.textMuted;
  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={def.label}
      style={({ pressed }) => [
        styles.item,
        isActive && styles.itemActive,
        pressed && !isActive && styles.itemPressed,
      ]}
      hitSlop={4}
    >
      <TabIcon type={def.key} tint={tint} />
      <Text style={[styles.label, isActive && styles.labelActive]}>
        {def.label}
      </Text>
    </Pressable>
  );
});

function TabIcon({ type, tint }: Readonly<{ type: TabKey; tint: string }>) {
  if (type === 'explore') {
    return (
      <View style={iconStyles.gridWrap}>
        <View style={[iconStyles.dot, { backgroundColor: tint }]} />
        <View style={[iconStyles.dot, { backgroundColor: tint }]} />
        <View style={[iconStyles.dot, { backgroundColor: tint }]} />
        <View style={[iconStyles.dot, { backgroundColor: tint }]} />
      </View>
    );
  }
  // profile
  return (
    <View style={iconStyles.profileWrap}>
      <View style={[iconStyles.profileHead, { borderColor: tint }]} />
      <View style={[iconStyles.profileShoulders, { borderColor: tint }]} />
    </View>
  );
}

export const FloatingTabBar = memo(FloatingTabBarComponent);

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: TAB_BAR_SIDE_MARGIN,
    right: TAB_BAR_SIDE_MARGIN,
  },
  bar: {
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: colors.surface,
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 6,
    ...shadows.soft,
  },
  item: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: (TAB_BAR_HEIGHT - 12) / 2,
    gap: spacing.sm,
  },
  itemActive: {
    backgroundColor: colors.ink,
  },
  itemPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
    color: colors.textMuted,
  },
  labelActive: {
    color: colors.textInverse,
  },
});

const iconStyles = StyleSheet.create({
  gridWrap: {
    width: 14,
    height: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'space-between',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 1.5,
  },
  profileWrap: {
    width: 14,
    height: 15,
    alignItems: 'center',
  },
  profileHead: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    borderWidth: 1.4,
  },
  profileShoulders: {
    width: 13,
    height: 7,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderWidth: 1.4,
    borderBottomWidth: 0,
    marginTop: 1,
  },
});
