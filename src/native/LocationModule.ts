import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { destinationPoint } from './geo';

/**
 * JS surface for the native `LocationModule` bridge.
 *
 * Native implementations live at:
 *   iOS     → ios/neighbourly/LocationModule.mm    (CLLocationManager)
 *   Android → android/app/src/main/java/com/neighbourly/location/LocationModule.kt
 *             (LocationManager.getLastKnownLocation)
 *
 * On Android we must request the runtime `ACCESS_FINE_LOCATION` permission
 * from JS before invoking the native method — the native side re-checks
 * and rejects if the user hasn't granted it. iOS handles its own permission
 * prompt inside the native module via `CLLocationManager
 * requestWhenInUseAuthorization`.
 *
 * If the native module has not been linked (Jest, or the iOS file not yet
 * added to the Xcode target) we fall back to a pure-JS implementation so
 * the UI keeps functioning.
 */

export interface Coordinates {
  latitude: number;
  longitude: number;
  /** iOS: from CLLocation; Android: from Location.getAccuracy(). */
  accuracy: number;
  /** ISO-8601 timestamp string. */
  timestamp: string;
  /** Which side of the bridge produced the value. */
  source: 'ios-native' | 'android-native' | 'js-fallback';
}

/**
 * A single sampled point around the user's location.
 * `distanceKm` and `bearingDeg` are computed on the native side so the JS
 * layer never has to redo the great-circle math.
 */
export interface NearbyPoint {
  latitude: number;
  longitude: number;
  distanceKm: number;
  /** Compass bearing (deg from north, clockwise) from origin to point. */
  bearingDeg: number;
}

export interface NearbyCoordinatesResult {
  origin: { latitude: number; longitude: number };
  radiusKm: number;
  points: NearbyPoint[];
  timestamp: string;
  source: 'ios-native' | 'android-native' | 'js-fallback';
}

export interface NearbyOptions {
  radiusKm?: number;
  count?: number;
}

interface NativeLocationModule {
  getCurrentLocation(): Promise<Coordinates>;
  getNearbyCoordinates?: (
    radiusKm: number,
    count: number,
  ) => Promise<NearbyCoordinatesResult>;
}

const native: NativeLocationModule | undefined =
  NativeModules.LocationModule as NativeLocationModule | undefined;

const JS_FALLBACK_ORIGIN = { latitude: 51.5074, longitude: -0.1278 };

const JS_FALLBACK: Coordinates = {
  ...JS_FALLBACK_ORIGIN,
  accuracy: 25,
  timestamp: new Date().toISOString(),
  source: 'js-fallback',
};

const DEFAULT_RADIUS_KM = 1.5;
const DEFAULT_COUNT = 6;
const MAX_COUNT = 50;

function clampCount(count: number | undefined): number {
  if (!count || count <= 0) return DEFAULT_COUNT;
  return Math.min(count, MAX_COUNT);
}

function clampRadius(radiusKm: number | undefined): number {
  if (!radiusKm || radiusKm <= 0) return DEFAULT_RADIUS_KM;
  return radiusKm;
}

/**
 * Prompt the user for `ACCESS_FINE_LOCATION` on Android. Returns `true` if
 * granted (already-granted counts). On other platforms this is a no-op and
 * returns `true` so callers can await it unconditionally.
 */
async function ensureAndroidPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const already = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
    if (already) return true;
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'Share your location',
        message:
          'Neighbourly uses your location to show trusted pros nearby.',
        buttonPositive: 'Allow',
        buttonNegative: 'Not now',
      },
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

/**
 * Pure-JS mirror of the native sampler so the UI still works when the bridge
 * isn't linked. Uses the same golden-angle bearings + sqrt-radii distribution
 * for a stable, evenly-spread ring.
 */
function sampleNearbyJS(
  origin: { latitude: number; longitude: number },
  radiusKm: number,
  count: number,
): NearbyPoint[] {
  const points: NearbyPoint[] = [];
  for (let i = 0; i < count; i++) {
    const bearing = (i * 137.508) % 360;
    const distanceKm = radiusKm * Math.sqrt((i + 1) / count);
    const { latitude, longitude } = destinationPoint(
      origin,
      distanceKm,
      bearing,
    );
    points.push({ latitude, longitude, distanceKm, bearingDeg: bearing });
  }
  return points;
}

export const LocationModule = {
  async getCurrentLocation(): Promise<Coordinates> {
    if (!native || typeof native.getCurrentLocation !== 'function') {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.warn(
          `[LocationModule] Native module not linked on ${Platform.OS}. ` +
            'Returning JS fallback. See src/native/LocationModule.ts for setup notes.',
        );
      }
      return JS_FALLBACK;
    }

    if (Platform.OS === 'android') {
      const granted = await ensureAndroidPermission();
      if (!granted) {
        throw new Error(
          'Location permission denied. Enable it in Settings › Apps › Neighbourly.',
        );
      }
    }

    return native.getCurrentLocation();
  },

  /**
   * Returns a set of coordinates near the user's current position. Delegates
   * to the native module when available; otherwise samples in JS so the UI
   * still has data to show. Each point carries its distance + bearing so
   * consumers don't need to re-derive them.
   */
  async getNearbyCoordinates(
    options: NearbyOptions = {},
  ): Promise<NearbyCoordinatesResult> {
    const radiusKm = clampRadius(options.radiusKm);
    const count = clampCount(options.count);

    if (native && typeof native.getNearbyCoordinates === 'function') {
      return native.getNearbyCoordinates(radiusKm, count);
    }

    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn(
        `[LocationModule] getNearbyCoordinates not linked on ${Platform.OS}. ` +
          'Sampling in JS.',
      );
    }
    return {
      origin: JS_FALLBACK_ORIGIN,
      radiusKm,
      points: sampleNearbyJS(JS_FALLBACK_ORIGIN, radiusKm, count),
      timestamp: new Date().toISOString(),
      source: 'js-fallback',
    };
  },
};

/** Exposed for testing only. */
export const __testables = { sampleNearbyJS, clampCount, clampRadius };
