import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  ListRenderItem,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryFilter } from '../components/CategoryFilter';
import { useTabBarSpacing } from '../components/FloatingTabBar';
import { LocationHeader } from '../components/LocationHeader';
import { RatingFilter } from '../components/RatingFilter';
import {
  SERVICE_CARD_HEIGHT,
  ServiceCard,
} from '../components/ServiceCard';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/StatusViews';
import { usePreferences } from '../context/PreferencesContext';
import { useServiceFilters } from '../hooks/useServiceFilters';
import { useServices } from '../hooks/useServices';
import { colors, radii, spacing, typography } from '../theme';
import type { Service, ServiceCategory } from '../types/Service';
import {
  CATEGORY_LABEL,
  CATEGORY_META,
} from '../types/Service';

/**
 * Services list screen — reached by tapping a tile on CategoriesScreen.
 *
 * Composition:
 *   useServices()        – REST fetch state machine
 *   useServiceFilters()  – client-side filter selector (pre-seeded with the
 *                          category the user tapped)
 *   usePreferences()     – shared search radius (set on ProfileScreen)
 *
 * Performance techniques applied on the FlatList:
 *   - `keyExtractor` returns a stable string id → skips array-index churn.
 *   - `getItemLayout` provides fixed row metrics → constant-time scroll to
 *     index and cheaper initial layout.
 *   - `initialNumToRender` / `windowSize` / `maxToRenderPerBatch` tuned so
 *     the first paint is fast and off-screen work is bounded.
 *   - `removeClippedSubviews` reclaims native views on Android.
 *   - `renderItem` and event handlers are wrapped in `useCallback`, and the
 *     row component itself is a `React.memo` so filter toggles do not
 *     re-render un-changed rows.
 */

type Props = Readonly<{
  initialCategory?: ServiceCategory;
  onBack: () => void;
  onOpenProfile?: () => void;
}>;

export function ServicesScreen({ initialCategory, onBack, onOpenProfile }: Props) {
  const insets = useSafeAreaInsets();
  const tabBarSpacing = useTabBarSpacing();
  const { searchRadiusKm } = usePreferences();

  const [simulateError, setSimulateError] = useState(false);
  const services = useServices();

  // Trim the list to the user's chosen radius *before* the category / rating
  // filters run so the "showing N of M" summary reflects the visible set.
  const servicesInRadius = useMemo(
    () => services.data.filter(svc => svc.distanceKm <= searchRadiusKm),
    [services.data, searchRadiusKm],
  );

  const {
    filters,
    filtered,
    toggleCategory,
    setMinRating,
    clearFilters,
    activeFilterCount,
  } = useServiceFilters(servicesInRadius, initialCategory);

  const handleRetry = useCallback(() => {
    services.refetch({ simulateError: false });
    setSimulateError(false);
  }, [services]);

  const handleToggleSimulateError = useCallback(
    (next: boolean) => {
      setSimulateError(next);
      services.refetch({ simulateError: next });
    },
    [services],
  );

  const renderItem: ListRenderItem<Service> = useCallback(
    ({ item }) => <ServiceCard service={item} />,
    [],
  );

  const keyExtractor = useCallback((item: Service) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<Service> | null | undefined, index: number) => ({
      length: SERVICE_CARD_HEIGHT + 12, // card height + vertical margin
      offset: (SERVICE_CARD_HEIGHT + 12) * index,
      index,
    }),
    [],
  );

  const { title, monogram, subtitle } = useMemo(
    () => resolveHeader(initialCategory),
    [initialCategory],
  );

  const isInitialLoading =
    services.status === 'loading' && services.data.length === 0;
  const isInitialError =
    services.status === 'error' && services.data.length === 0;

  const listHeader = useMemo(
    () => (
      <View style={styles.filterBlock}>
        <CategoryFilter
          selected={filters.categories}
          onToggle={toggleCategory}
        />
        <RatingFilter value={filters.minRating} onChange={setMinRating} />
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>
            Showing{' '}
            <Text style={styles.summaryStrong}>{filtered.length}</Text>
            {' of '}
            {services.data.length} · within{' '}
            <Text style={styles.summaryStrong}>{formatKm(searchRadiusKm)} km</Text>
          </Text>
          {activeFilterCount > 0 ? (
            <Pressable onPress={clearFilters} accessibilityRole="button">
              <Text style={styles.clearLink}>Clear filters</Text>
            </Pressable>
          ) : (
            <Text style={styles.filtersHint}>No filters</Text>
          )}
        </View>
      </View>
    ),
    [
      filters.categories,
      filters.minRating,
      toggleCategory,
      setMinRating,
      filtered.length,
      services.data.length,
      searchRadiusKm,
      activeFilterCount,
      clearFilters,
    ],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LocationHeader onProfilePress={onOpenProfile} />
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back to categories"
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
            hitSlop={12}
          >
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>

          <View style={styles.headerCenter}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerMonogram}>
                <Text style={styles.headerMonogramText}>{monogram}</Text>
              </View>
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
            </View>
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.radiusChip}>
              <Text style={styles.radiusChipValue}>
                {formatKm(searchRadiusKm)}
              </Text>
              <Text style={styles.radiusChipUnit}>km</Text>
            </View>
          </View>
        </View>

        <View style={styles.debugRow}>
          <Text style={styles.debugLabel}>Simulate error</Text>
          <Switch
            value={simulateError}
            onValueChange={handleToggleSimulateError}
            accessibilityLabel="Toggle simulated network error"
            trackColor={{ false: colors.border, true: colors.ink }}
            thumbColor={colors.surface}
            ios_backgroundColor={colors.border}
          />
        </View>
      </View>

      {renderBody({
        isInitialLoading,
        isInitialError,
        services,
        filtered,
        listHeader,
        renderItem,
        keyExtractor,
        getItemLayout,
        onRetry: handleRetry,
        tabBarSpacing,
      })}
    </View>
  );
}

interface RenderBodyArgs {
  isInitialLoading: boolean;
  isInitialError: boolean;
  services: ReturnType<typeof useServices>;
  filtered: Service[];
  listHeader: React.ReactElement;
  renderItem: ListRenderItem<Service>;
  keyExtractor: (item: Service) => string;
  getItemLayout: (
    data: ArrayLike<Service> | null | undefined,
    index: number,
  ) => { length: number; offset: number; index: number };
  onRetry: () => void;
  tabBarSpacing: number;
}

function renderBody(args: RenderBodyArgs) {
  const {
    isInitialLoading,
    isInitialError,
    services,
    filtered,
    listHeader,
    renderItem,
    keyExtractor,
    getItemLayout,
    onRetry,
    tabBarSpacing,
  } = args;

  if (isInitialLoading) return <LoadingState />;
  if (isInitialError) {
    return (
      <ErrorState
        message={services.error ?? 'Unable to load services.'}
        onRetry={onRetry}
      />
    );
  }
  return (
    <FlatList
      data={filtered}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      getItemLayout={getItemLayout}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={<EmptyState />}
      contentContainerStyle={
        filtered.length === 0
          ? [styles.emptyContent, { paddingBottom: tabBarSpacing }]
          : [styles.listContent, { paddingBottom: tabBarSpacing }]
      }
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      removeClippedSubviews
      refreshControl={
        <RefreshControl
          refreshing={services.status === 'loading'}
          onRefresh={() => services.refetch()}
          tintColor={colors.textPrimary}
        />
      }
    />
  );
}

function resolveHeader(
  initialCategory: ServiceCategory | undefined,
): {
  title: string;
  monogram: string;
  subtitle: string;
} {
  if (initialCategory) {
    return {
      title: `${CATEGORY_LABEL[initialCategory]}s`,
      monogram: CATEGORY_META[initialCategory].monogram,
      subtitle: CATEGORY_META[initialCategory].tagline,
    };
  }
  return {
    title: 'All services',
    monogram: 'NB',
    subtitle: 'Every category in your area',
  };
}

function formatKm(km: number): string {
  return Number.isInteger(km) ? String(km) : km.toFixed(1);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  backGlyph: {
    fontSize: 22,
    lineHeight: 22,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: -2,
  },
  headerCenter: {
    flex: 1,
    marginLeft: spacing.md,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerMonogram: {
    width: 22,
    height: 22,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMonogramText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: colors.textPrimary,
  },
  title: {
    ...typography.title,
    flexShrink: 1,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    color: colors.textMuted,
  },
  headerRight: {
    marginLeft: spacing.sm,
  },
  radiusChip: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceMuted,
    gap: 2,
  },
  radiusChipValue: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: -0.1,
    color: colors.textPrimary,
  },
  radiusChipUnit: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  debugRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  debugLabel: {
    ...typography.caption,
  },
  filterBlock: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  summaryText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  summaryStrong: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  clearLink: {
    fontSize: 12,
    color: colors.textPrimary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  filtersHint: {
    ...typography.caption,
  },
  listContent: {
    paddingBottom: spacing.xxl,
  },
  emptyContent: {
    flexGrow: 1,
  },
});
