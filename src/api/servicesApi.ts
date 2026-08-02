import type { Service } from '../types/Service';
import { MOCK_SERVICES } from './mockData';

/**
 * Thin REST wrapper for the "services" resource.
 *
 * The screen never touches `fetch` directly — this module is the single I/O
 * seam, which keeps the hooks pure and makes swapping the transport (REST,
 * GraphQL, offline cache) a one-file change.
 *
 * Behaviour:
 *   - If `REMOTE_URL` is defined, we perform a real GET against it.
 *   - Otherwise we resolve the bundled `MOCK_SERVICES` after a small delay so
 *     the loading state is observable in the simulator.
 *   - `simulateError` short-circuits the promise. It powers the "Simulate
 *     error" toggle in the UI so error handling is easy to demo on video.
 */

const REMOTE_URL: string | null = null; // set to a URL to hit a live REST API

const NETWORK_DELAY_MS = 700;

export class ServicesApiError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'ServicesApiError';
  }
}

export interface FetchServicesOptions {
  signal?: AbortSignal;
  simulateError?: boolean;
}

export async function fetchServices(
  options: FetchServicesOptions = {},
): Promise<Service[]> {
  const { signal, simulateError = false } = options;

  await delay(NETWORK_DELAY_MS, signal);

  if (simulateError) {
    throw new ServicesApiError(
      'Unable to reach the services API. Please check your connection.',
    );
  }

  if (REMOTE_URL) {
    try {
      const res = await fetch(REMOTE_URL, { signal });
      if (!res.ok) {
        throw new ServicesApiError(
          `Request failed with status ${res.status}`,
        );
      }
      const json = (await res.json()) as Service[];
      return json;
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        throw err;
      }
      throw new ServicesApiError(
        'Unable to reach the services API.',
        err,
      );
    }
  }

  return MOCK_SERVICES;
}

function makeAbortError(): Error {
  const err = new Error('Aborted');
  err.name = 'AbortError';
  return err;
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(makeAbortError());
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(makeAbortError());
    });
  });
}
