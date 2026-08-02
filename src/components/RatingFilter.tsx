import React, { memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '../theme';

type Props = Readonly<{
  value: number; // 0, 3, 4, 4.5
  onChange: (value: number) => void;
}>;

const OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0, label: 'Any' },
  { value: 3, label: '3.0+' },
  { value: 4, label: '4.0+' },
  { value: 4.5, label: '4.5+' },
];

function RatingFilterComponent({ value, onChange }: Props) {
  return (
    <View style={styles.container} accessibilityLabel="Minimum rating filter">
      <Text style={styles.label}>Minimum rating</Text>
      <View style={styles.row}>
        {OPTIONS.map(opt => (
          <RatingButton
            key={opt.value}
            label={opt.label}
            isSelected={value === opt.value}
            optionValue={opt.value}
            onChange={onChange}
          />
        ))}
      </View>
    </View>
  );
}

type RatingButtonProps = Readonly<{
  label: string;
  optionValue: number;
  isSelected: boolean;
  onChange: (value: number) => void;
}>;

const RatingButton = memo(function RatingButton({
  label,
  optionValue,
  isSelected,
  onChange,
}: RatingButtonProps) {
  const handlePress = useCallback(
    () => onChange(optionValue),
    [optionValue, onChange],
  );
  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      style={({ pressed }) => [
        styles.pill,
        isSelected && styles.pillSelected,
        pressed && styles.pillPressed,
      ]}
    >
      <Text style={[styles.pillText, isSelected && styles.pillTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
});

export const RatingFilter = memo(RatingFilterComponent);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  label: {
    ...typography.overline,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    minWidth: 56,
    alignItems: 'center',
  },
  pillSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  pillPressed: {
    opacity: 0.7,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  pillTextSelected: {
    color: colors.textInverse,
  },
});
