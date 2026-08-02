import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

import type { LatLng } from '../native/geo';

/**
 * Cross-cutting user preferences shared between screens.
 *
 * Right now that's the "search radius" (km) plus an optional manual
 * location override. The header sheet writes to `manualCoords` when the
 * user picks a preset city; `null` means "use whatever the GPS bridge
 * reports". Kept in Context (not global state) so consumers only re-render
 * when the value they care about changes and so there is nothing to
 * hydrate at startup.
 */

export const MIN_RADIUS_KM = 1;
export const MAX_RADIUS_KM = 25;
export const RADIUS_STEP_KM = 0.5;
export const DEFAULT_RADIUS_KM = 5;

interface PreferencesValue {
  searchRadiusKm: number;
  setSearchRadiusKm: (value: number) => void;
  incrementRadius: () => void;
  decrementRadius: () => void;
  manualCoords: LatLng | null;
  setManualCoords: (value: LatLng | null) => void;
}

const PreferencesContext = createContext<PreferencesValue | undefined>(
  undefined,
);

function clampRadius(value: number): number {
  if (Number.isNaN(value)) return DEFAULT_RADIUS_KM;
  if (value < MIN_RADIUS_KM) return MIN_RADIUS_KM;
  if (value > MAX_RADIUS_KM) return MAX_RADIUS_KM;
  // Snap to 0.5 km grid so +/- always land on a "clean" value.
  return Math.round(value / RADIUS_STEP_KM) * RADIUS_STEP_KM;
}

export function PreferencesProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [searchRadiusKm, setSearchRadiusKmState] =
    useState<number>(DEFAULT_RADIUS_KM);
  const [manualCoords, setManualCoordsState] = useState<LatLng | null>(null);

  const setSearchRadiusKm = useCallback((value: number) => {
    setSearchRadiusKmState(clampRadius(value));
  }, []);

  const incrementRadius = useCallback(() => {
    setSearchRadiusKmState(prev => clampRadius(prev + RADIUS_STEP_KM));
  }, []);

  const decrementRadius = useCallback(() => {
    setSearchRadiusKmState(prev => clampRadius(prev - RADIUS_STEP_KM));
  }, []);

  const setManualCoords = useCallback((value: LatLng | null) => {
    setManualCoordsState(value);
  }, []);

  const value = useMemo<PreferencesValue>(
    () => ({
      searchRadiusKm,
      setSearchRadiusKm,
      incrementRadius,
      decrementRadius,
      manualCoords,
      setManualCoords,
    }),
    [
      searchRadiusKm,
      setSearchRadiusKm,
      incrementRadius,
      decrementRadius,
      manualCoords,
      setManualCoords,
    ],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error(
      'usePreferences must be used inside <PreferencesProvider>. ' +
        'Wrap the app root in App.tsx.',
    );
  }
  return ctx;
}
