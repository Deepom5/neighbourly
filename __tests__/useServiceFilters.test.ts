import { applyFilters } from '../src/hooks/useServiceFilters';
import type { Service, ServiceCategory } from '../src/types/Service';

function make(id: string, category: ServiceCategory, rating: number): Service {
  return {
    id,
    name: id,
    providerName: id,
    category,
    rating,
    reviewCount: 0,
    distanceKm: 1,
    hourlyRate: 0,
    description: '',
    available: true,
  };
}

const services: Service[] = [
  make('p-hi', 'plumber', 4.8),
  make('p-lo', 'plumber', 3.5),
  make('e-hi', 'electrician', 4.6),
  make('c-lo', 'cleaner', 2.9),
];

describe('applyFilters', () => {
  test('returns full list when no filters are set', () => {
    const out = applyFilters(services, {
      categories: new Set(),
      minRating: 0,
    });
    expect(out).toHaveLength(4);
  });

  test('filters by a single category', () => {
    const out = applyFilters(services, {
      categories: new Set(['plumber']),
      minRating: 0,
    });
    expect(out.map(s => s.id)).toEqual(['p-hi', 'p-lo']);
  });

  test('filters by minimum rating', () => {
    const out = applyFilters(services, {
      categories: new Set(),
      minRating: 4,
    });
    expect(out.map(s => s.id).sort()).toEqual(['e-hi', 'p-hi']);
  });

  test('combines category + rating (AND semantics)', () => {
    const out = applyFilters(services, {
      categories: new Set(['plumber', 'electrician']),
      minRating: 4.5,
    });
    expect(out.map(s => s.id).sort()).toEqual(['e-hi', 'p-hi']);
  });

  test('multi-category selection unions matching items', () => {
    const out = applyFilters(services, {
      categories: new Set(['plumber', 'cleaner']),
      minRating: 0,
    });
    expect(out.map(s => s.id).sort()).toEqual(['c-lo', 'p-hi', 'p-lo']);
  });
});
