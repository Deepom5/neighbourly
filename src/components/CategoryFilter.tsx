import React, { memo, useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { colors, radii, spacing } from '../theme';
import type { ServiceCategory } from '../types/Service';
import {
  ALL_CATEGORIES,
  CATEGORY_LABEL,
  CATEGORY_META,
} from '../types/Service';

type Props = Readonly<{
  selected: Set<ServiceCategory>;
  onToggle: (category: ServiceCategory) => void;
}>;

function CategoryFilterComponent({ selected, onToggle }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityLabel="Category filters"
    >
      {ALL_CATEGORIES.map(cat => (
        <CategoryChip
          key={cat}
          category={cat}
          isSelected={selected.has(cat)}
          onToggle={onToggle}
        />
      ))}
    </ScrollView>
  );
}

type ChipProps = Readonly<{
  category: ServiceCategory;
  isSelected: boolean;
  onToggle: (category: ServiceCategory) => void;
}>;

const CategoryChip = memo(function CategoryChip({
  category,
  isSelected,
  onToggle,
}: ChipProps) {
  const handlePress = useCallback(
    () => onToggle(category),
    [category, onToggle],
  );
  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      style={({ pressed }) => [
        styles.chip,
        isSelected && styles.chipSelected,
        pressed && styles.chipPressed,
      ]}
    >
      <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
        {CATEGORY_LABEL[category]}
      </Text>
      <Text
        style={[
          styles.chipMono,
          isSelected && styles.chipMonoSelected,
        ]}
      >
        {CATEGORY_META[category].monogram}
      </Text>
    </Pressable>
  );
});

export const CategoryFilter = memo(CategoryFilterComponent);

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    gap: 8,
  },
  chipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipPressed: {
    opacity: 0.7,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    letterSpacing: -0.1,
  },
  chipTextSelected: {
    color: colors.textInverse,
  },
  chipMono: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: colors.textMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  chipMonoSelected: {
    color: colors.textInverse,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
});
