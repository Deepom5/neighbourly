import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  ListRenderItem,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryTile } from '../components/CategoryTile';
import {
  useTabBarSpacing,
} from '../components/FloatingTabBar';
import { LocationHeader } from '../components/LocationHeader';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/StatusViews';
import { useServices } from '../hooks/useServices';
import { colors, radii, spacing, typography } from '../theme';
import type { ServiceCategory } from '../types/Service';
import {
  ALL_CATEGORIES,
  CATEGORY_LABEL,
  CATEGORY_META,
} from '../types/Service';

/**
 * Landing screen — the editorial category directory.
 *
 * Layout:
 *   1. Compact hero (wordmark overline + display headline + location line).
 *   2. Metrics strip — key figures on a single hairline-bordered row.
 *   3. Full-width "All Services" featured tile (near-black surface).
 *   4. 2-column grid of category tiles.
 *
 * The featured tile lives inside the FlatList header rather than the grid
 * itself because RN's `numColumns` cannot reflow a single row that spans
 * both columns.
 */

type Selection = ServiceCategory | 'all';

type Props = Readonly<{
  onSelectCategory: (selection: Selection) => void;
  onOpenProfile?: () => void;
}>;

interface TileItem {
  key: ServiceCategory;
  value: ServiceCategory;
  title: string;
  tagline: string;
  monogram: string;
  accent: string;
  count: number;
}

export function CategoriesScreen({ onSelectCategory, onOpenProfile }: Props) {
  const insets = useSafeAreaInsets();
  const tabBarSpacing = useTabBarSpacing();
  const services = useServices();

  const { tiles, allCount } = useMemo(() => {
    const countBy = new Map<ServiceCategory, number>();
    for (const svc of services.data) {
      countBy.set(svc.category, (countBy.get(svc.category) ?? 0) + 1);
    }
    const built: TileItem[] = ALL_CATEGORIES.map(cat => ({
      key: cat,
      value: cat,
      title: CATEGORY_LABEL[cat],
      tagline: CATEGORY_META[cat].tagline,
      monogram: CATEGORY_META[cat].monogram,
      accent: CATEGORY_META[cat].accent,
      count: countBy.get(cat) ?? 0,
    }));
    return { tiles: built, allCount: services.data.length };
  }, [services.data]);

  const renderItem: ListRenderItem<TileItem> = useCallback(
    ({ item }) => (
      <View style={styles.gridCell}>
        <CategoryTile
          value={item.value}
          title={item.title}
          tagline={item.tagline}
          monogram={item.monogram}
          accent={item.accent}
          count={item.count}
          onPress={onSelectCategory}
        />
      </View>
    ),
    [onSelectCategory],
  );

  const keyExtractor = useCallback((item: TileItem) => item.key, []);

  const header = useMemo(
    () => (
      <View>
        <Hero totalServices={allCount} />
        <View style={styles.featuredWrapper}>
          <CategoryTile
            value="all"
            title="All Services"
            tagline="Every trusted pro in your neighbourhood"
            monogram="NB"
            accent={colors.ink}
            count={allCount}
            featured
            onPress={onSelectCategory}
          />
        </View>
        <View style={styles.sectionHeadingRow}>
          <Text style={styles.overline}>Browse by category</Text>
          <Text style={styles.sectionHeadingCount}>
            {ALL_CATEGORIES.length}
          </Text>
        </View>
      </View>
    ),
    [allCount, onSelectCategory],
  );

  if (services.status === 'loading' && services.data.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <LocationHeader onProfilePress={onOpenProfile} />
        <View style={styles.heroPadding}>
          <Hero totalServices={0} />
        </View>
        <LoadingState />
      </View>
    );
  }

  if (services.status === 'error' && services.data.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <LocationHeader onProfilePress={onOpenProfile} />
        <View style={styles.heroPadding}>
          <Hero totalServices={0} />
        </View>
        <ErrorState
          message={services.error ?? 'Unable to load categories.'}
          onRetry={() => services.refetch()}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LocationHeader onProfilePress={onOpenProfile} />
      <FlatList
        data={tiles}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState />}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: tabBarSpacing },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={services.status === 'loading'}
            onRefresh={() => services.refetch()}
            tintColor={colors.textPrimary}
          />
        }
      />
    </View>
  );
}

type HeroProps = Readonly<{
  totalServices: number;
}>;

function Hero({ totalServices }: HeroProps) {
  return (
    <View style={styles.hero}>
      <View style={styles.wordmarkRow}>
        <View style={styles.wordmarkMonogram}>
          <Text style={styles.wordmarkMonogramText}>NB</Text>
        </View>
        <Text style={styles.wordmark}>Neighbourly</Text>
      </View>

      <Text style={styles.headline}>
        Trusted local pros,{'\n'}on demand.
      </Text>

      <View style={styles.metricRow}>
        <Metric label="Pros nearby" value={String(totalServices)} />
        <View style={styles.metricDivider} />
        <Metric label="Categories" value={String(ALL_CATEGORIES.length)} />
        <View style={styles.metricDivider} />
        <Metric label="Avg. rating" value="4.5" suffix="/5" />
      </View>
    </View>
  );
}

type MetricProps = Readonly<{
  label: string;
  value: string;
  suffix?: string;
}>;

function Metric({ label, value, suffix }: MetricProps) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricValueRow}>
        <Text style={styles.metricValue}>{value}</Text>
        {suffix ? <Text style={styles.metricSuffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  heroPadding: {
    paddingHorizontal: spacing.lg,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  columnWrapper: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  gridCell: {
    flex: 1,
  },
  featuredWrapper: {
    marginBottom: spacing.xl,
  },
  hero: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  wordmarkMonogram: {
    width: 24,
    height: 24,
    borderRadius: radii.sm,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkMonogramText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: colors.textInverse,
  },
  wordmark: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.2,
    color: colors.textPrimary,
  },
  headline: {
    ...typography.display,
    lineHeight: 34,
  },
  metricRow: {
    marginTop: spacing.xl,
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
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
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  metricSuffix: {
    marginLeft: 2,
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  metricDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  overline: {
    ...typography.overline,
  },
  sectionHeadingCount: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
});
