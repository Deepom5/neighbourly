import { __testables } from '../src/hooks/useServices';
import type { Service } from '../src/types/Service';

const { reducer, initialState } = __testables;

const sample: Service[] = [
  {
    id: 'a',
    name: 'A',
    providerName: 'A',
    category: 'plumber',
    rating: 4.5,
    reviewCount: 10,
    distanceKm: 1,
    hourlyRate: 40,
    description: '',
    available: true,
  },
];

describe('useServices reducer', () => {
  test('initial state is idle', () => {
    expect(initialState).toEqual({ status: 'idle', data: [], error: null });
  });

  test('FETCH_START clears error and preserves data', () => {
    const next = reducer(
      { status: 'error', data: sample, error: 'boom' },
      { type: 'FETCH_START' },
    );
    expect(next).toEqual({ status: 'loading', data: sample, error: null });
  });

  test('FETCH_SUCCESS installs new data', () => {
    const next = reducer(initialState, {
      type: 'FETCH_SUCCESS',
      payload: sample,
    });
    expect(next.status).toBe('success');
    expect(next.data).toEqual(sample);
    expect(next.error).toBeNull();
  });

  test('FETCH_ERROR sets error message but keeps prior data', () => {
    const next = reducer(
      { status: 'success', data: sample, error: null },
      { type: 'FETCH_ERROR', payload: 'nope' },
    );
    expect(next.status).toBe('error');
    expect(next.data).toEqual(sample);
    expect(next.error).toBe('nope');
  });
});
