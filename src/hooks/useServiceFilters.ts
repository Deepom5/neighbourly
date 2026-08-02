import { useCallback, useMemo, useState } from 'react';
import type { Service, ServiceCategory } from '../types/Service';

/**
 * `useServiceFilters` – client-side filter state + memoised selector.
 *
 * The filter application is pulled out of the render tree via `useMemo` so
 * that toggling an unrelated piece of state (e.g. pull-to-refresh spinner)
 * does not re-run the `.filter()` pass. Kept as a separate hook from
 * `useServices` so the data-fetching layer stays reusable in contexts where
 * filtering is not needed.
 */

export interface ServiceFilters {
  categories: Set<ServiceCategory>; // empty = "all"
  minRating: number; // 0..5, inclusive lower bound
}

const DEFAULT_FILTERS: ServiceFilters = {
  categories: new Set<ServiceCategory>(),
  minRating: 0,
};

export interface UseServiceFiltersResult {
  filters: ServiceFilters;
  filtered: Service[];
  toggleCategory: (category: ServiceCategory) => void;
  setMinRating: (rating: number) => void;
  clearFilters: () => void;
  activeFilterCount: number;
}

export function useServiceFilters(
  services: Service[],
  initialCategory?: ServiceCategory,
): UseServiceFiltersResult {
  const [filters, setFilters] = useState<ServiceFilters>(() =>
    initialCategory
      ? { categories: new Set([initialCategory]), minRating: 0 }
      : DEFAULT_FILTERS,
  );

  const toggleCategory = useCallback((category: ServiceCategory) => {
    setFilters(prev => {
      const next = new Set(prev.categories);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return { ...prev, categories: next };
    });
  }, []);

  const setMinRating = useCallback((rating: number) => {
    setFilters(prev => ({ ...prev, minRating: rating }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({ categories: new Set(), minRating: 0 });
  }, []);

  const filtered = useMemo(
    () => applyFilters(services, filters),
    [services, filters],
  );

  const activeFilterCount =
    filters.categories.size + (filters.minRating > 0 ? 1 : 0);

  return {
    filters,
    filtered,
    toggleCategory,
    setMinRating,
    clearFilters,
    activeFilterCount,
  };
}

export function applyFilters(
  services: Service[],
  filters: ServiceFilters,
): Service[] {
  const { categories, minRating } = filters;
  const hasCategoryFilter = categories.size > 0;
  const hasRatingFilter = minRating > 0;

  if (!hasCategoryFilter && !hasRatingFilter) return services;

  return services.filter(svc => {
    if (hasCategoryFilter && !categories.has(svc.category)) return false;
    if (hasRatingFilter && svc.rating < minRating) return false;
    return true;
  });
}
