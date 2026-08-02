/**
 * Domain types for the "local services" module.
 *
 * Kept intentionally narrow (no UI/state concerns leak in) so the API layer,
 * hooks and components can all depend on this without cyclic references.
 */

export type ServiceCategory =
  | 'plumber'
  | 'electrician'
  | 'cleaner'
  | 'gardener'
  | 'carpenter'
  | 'painter'
  | 'handyman';

export interface Service {
  id: string;
  name: string;
  providerName: string;
  category: ServiceCategory;
  /** Average rating from 0 to 5, one decimal precision. */
  rating: number;
  reviewCount: number;
  /** Straight-line distance from the user's location in km. */
  distanceKm: number;
  /** Hourly rate in the user's local currency. */
  hourlyRate: number;
  description: string;
  available: boolean;
}

export const ALL_CATEGORIES: ServiceCategory[] = [
  'plumber',
  'electrician',
  'cleaner',
  'gardener',
  'carpenter',
  'painter',
  'handyman',
];

export const CATEGORY_LABEL: Record<ServiceCategory, string> = {
  plumber: 'Plumber',
  electrician: 'Electrician',
  cleaner: 'Cleaner',
  gardener: 'Gardener',
  carpenter: 'Carpenter',
  painter: 'Painter',
  handyman: 'Handyman',
};

/**
 * Presentational metadata for each category. Kept next to the type so
 * screens, tiles and cards never disagree on the monogram or accent.
 *
 * We use two-letter monograms (Bloomberg / broker style) instead of emoji so
 * the UI reads as editorial and works consistently across platforms and
 * accessibility settings. Accents are desaturated on purpose.
 */
export interface CategoryMeta {
  monogram: string; // 2-letter badge shown on tiles, cards and chips
  accent: string; // desaturated brand-per-category colour, used sparingly
  accentSoft: string; // 8–12% tint for backgrounds
  tagline: string;
}

export const CATEGORY_META: Record<ServiceCategory, CategoryMeta> = {
  plumber: {
    monogram: 'PL',
    accent: '#1E3A8A',
    accentSoft: '#EEF2FF',
    tagline: 'Leaks, boilers & fittings',
  },
  electrician: {
    monogram: 'EL',
    accent: '#92400E',
    accentSoft: '#FEF3C7',
    tagline: 'Wiring, sockets & EV chargers',
  },
  cleaner: {
    monogram: 'CL',
    accent: '#115E59',
    accentSoft: '#CCFBF1',
    tagline: 'Deep, weekly & move-out cleans',
  },
  gardener: {
    monogram: 'GD',
    accent: '#166534',
    accentSoft: '#DCFCE7',
    tagline: 'Lawns, hedges & landscaping',
  },
  carpenter: {
    monogram: 'CP',
    accent: '#78350F',
    accentSoft: '#FEF3C7',
    tagline: 'Bespoke wood, floors & kitchens',
  },
  painter: {
    monogram: 'PT',
    accent: '#6B21A8',
    accentSoft: '#F3E8FF',
    tagline: 'Interior & exterior finishes',
  },
  handyman: {
    monogram: 'HM',
    accent: '#334155',
    accentSoft: '#F1F5F9',
    tagline: 'Assembly, mounting & repairs',
  },
};
