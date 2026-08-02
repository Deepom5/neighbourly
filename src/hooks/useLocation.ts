import { useCallback, useEffect, useState } from 'react';
import { LocationModule, type Coordinates } from '../native/LocationModule';

interface UseLocationState {
  coords: Coordinates | null;
  loading: boolean;
  error: string | null;
}

/**
 * Wraps the `LocationModule` bridge in a hook so screens can render the
 * user's coordinates without worrying about mount lifecycle. Deliberately
 * separate from `useServices` — location is not a hard prerequisite for
 * rendering the list, so it must not block the fetch.
 */
export function useLocation() {
  const [state, setState] = useState<UseLocationState>({
    coords: null,
    loading: true,
    error: null,
  });

  const refresh = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const coords = await LocationModule.getCurrentLocation();
      setState({ coords, loading: false, error: null });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to read location.';
      setState({ coords: null, loading: false, error: message });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    LocationModule.getCurrentLocation()
      .then(coords => {
        if (!cancelled) setState({ coords, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message =
          err instanceof Error ? err.message : 'Failed to read location.';
        setState({ coords: null, loading: false, error: message });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { ...state, refresh };
}
