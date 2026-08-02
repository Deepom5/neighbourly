import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '../theme';
import type { Service } from '../types/Service';
import { CATEGORY_LABEL, CATEGORY_META } from '../types/Service';

/**
 * Service row — editorial card.
 *
 * A hairline-bordered surface with the category monogram as a badge, the
 * business + provider stacked, and a tabular metadata footer (distance ·
 * hourly rate · reviews) separated by dividers. The rating badge is the only
 * emphasised element on the right so it acts as the primary anchor for the
 * eye.
 */

type Props = Readonly<{
  service: Service;
}>;

function ServiceCardComponent({ service }: Props) {
  const meta = CATEGORY_META[service.category];
  return (
    <View style={styles.card} accessibilityRole="button">
      <View style={styles.headerRow}>
        <View style={styles.monogram}>
          <Text style={styles.monogramText}>{meta.monogram}</Text>
        </View>

        <View style={styles.headerCenter}>
          <Text style={styles.name} numberOfLines={1}>
            {service.name}
          </Text>
          <View style={styles.providerRow}>
            <Text style={styles.provider} numberOfLines={1}>
              {service.providerName}
            </Text>
            <Text style={styles.providerDot}>·</Text>
            <Text
              style={[styles.categoryLabel, { color: meta.accent }]}
              numberOfLines={1}
            >
              {CATEGORY_LABEL[service.category]}
            </Text>
          </View>
        </View>

        <View style={styles.ratingBadge}>
          <Text style={styles.ratingText}>{service.rating.toFixed(1)}</Text>
          <Text style={styles.ratingStar}>★</Text>
        </View>
      </View>

      <Text style={styles.description} numberOfLines={2}>
        {service.description}
      </Text>

      <View style={styles.metaRow}>
        <MetaCell label="Distance" value={`${service.distanceKm.toFixed(1)} km`} />
        <MetaDivider />
        <MetaCell label="Rate" value={`₹${service.hourlyRate}/hr`} />
        <MetaDivider />
        <MetaCell label="Reviews" value={String(service.reviewCount)} />
        <View style={styles.statusColumn}>
          {service.available ? (
            <View style={styles.availablePill}>
              <View style={styles.availableDot} />
              <Text style={styles.availableText}>Available</Text>
            </View>
          ) : (
            <View style={styles.unavailablePill}>
              <Text style={styles.unavailableText}>Booked</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

function MetaCell({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <View style={styles.metaCell}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

function MetaDivider() {
  return <View style={styles.metaDivider} />;
}

/**
 * Card height used by `FlatList.getItemLayout` in ServicesScreen.
 * Kept next to the component so the two can never drift.
 */
export const SERVICE_CARD_HEIGHT = 168;

export const ServiceCard = memo(ServiceCardComponent);

const styles = StyleSheet.create({
  card: {
    height: SERVICE_CARD_HEIGHT,
    marginHorizontal: spacing.lg,
    marginVertical: 6,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monogram: {
    width: 40,
    height: 40,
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
  headerCenter: {
    flex: 1,
    marginHorizontal: spacing.md,
  },
  name: {
    ...typography.h3,
  },
  providerRow: {
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  provider: {
    fontSize: 12,
    color: colors.textMuted,
    flexShrink: 1,
  },
  providerDot: {
    marginHorizontal: 6,
    fontSize: 12,
    color: colors.textMuted,
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  ratingStar: {
    fontSize: 12,
    color: colors.warning,
  },
  description: {
    marginTop: spacing.md,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  metaRow: {
    marginTop: 'auto',
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.divider,
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaCell: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  metaValue: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  metaDivider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    backgroundColor: colors.border,
    marginHorizontal: spacing.sm,
  },
  statusColumn: {
    marginLeft: spacing.sm,
    alignItems: 'flex-end',
  },
  availablePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
    backgroundColor: colors.successSoft,
  },
  availableDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.success,
    marginRight: 4,
  },
  availableText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  unavailablePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
    backgroundColor: colors.dangerSoft,
  },
  unavailableText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.danger,
  },
});
