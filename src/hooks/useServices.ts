import { useCallback, useEffect, useReducer, useRef } from 'react';
import type { Service } from '../types/Service';
import { fetchServices, ServicesApiError } from '../api/servicesApi';

/**
 * `useServices` – data-fetching hook implemented as an explicit state machine
 * via `useReducer`.
 *
 * Why a reducer rather than a stack of `useState` calls (or a global store):
 *   - The fetching lifecycle has four discrete states (idle → loading →
 *     success | error) and their transitions are non-trivial (retry, abort,
 *     re-fetch). A reducer forces every transition to be named, which makes
 *     the flow trivially testable and eliminates whole classes of
 *     "loading = true AND error != null" bugs.
 *   - For a single feature module, pulling in Redux / Zustand / React Query
 *     would be overkill. `useReducer` gives us the same predictability with
 *     zero dependencies.
 *   - When the module grows (pagination, cache, mutations), the reducer can
 *     be lifted verbatim into a `ServicesProvider` — no rewrite required.
 */

export type ServicesStatus = 'idle' | 'loading' | 'success' | 'error';

interface ServicesState {
  status: ServicesStatus;
  data: Service[];
  error: string | null;
}

type Action =
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; payload: Service[] }
  | { type: 'FETCH_ERROR'; payload: string };

const initialState: ServicesState = {
  status: 'idle',
  data: [],
  error: null,
};

function extractErrorMessage(err: unknown): string {
  if (err instanceof ServicesApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Unknown error while loading services.';
}

function reducer(state: ServicesState, action: Action): ServicesState {
  switch (action.type) {
    case 'FETCH_START':
      return { status: 'loading', data: state.data, error: null };
    case 'FETCH_SUCCESS':
      return { status: 'success', data: action.payload, error: null };
    case 'FETCH_ERROR':
      return { status: 'error', data: state.data, error: action.payload };
    default:
      return state;
  }
}

// Exported for unit tests.
export const __testables = { reducer, initialState };

export interface UseServicesResult extends ServicesState {
  refetch: (options?: { simulateError?: boolean }) => void;
}

export function useServices(initialSimulateError = false): UseServicesResult {
  const [state, dispatch] = useReducer(reducer, initialState);
  const abortRef = useRef<AbortController | null>(null);
  const simulateErrorRef = useRef(initialSimulateError);

  const load = useCallback(
    (options?: { simulateError?: boolean }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (typeof options?.simulateError === 'boolean') {
        simulateErrorRef.current = options.simulateError;
      }

      dispatch({ type: 'FETCH_START' });

      fetchServices({
        signal: controller.signal,
        simulateError: simulateErrorRef.current,
      })
        .then(services => {
          if (controller.signal.aborted) return;
          dispatch({ type: 'FETCH_SUCCESS', payload: services });
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const message = extractErrorMessage(err);
          dispatch({ type: 'FETCH_ERROR', payload: message });
        });
    },
    [],
  );

  useEffect(() => {
    load();
    return () => abortRef.current?.abort();
  }, [load]);

  return { ...state, refetch: load };
}
