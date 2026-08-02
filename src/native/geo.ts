/**
 * Great-circle helpers used by the location layer.
 *
 * Kept as tiny pure functions (no dependencies, no `this`) so they're easy
 * to unit-test and cheap to call from render code. All angles are degrees
 * on the outside and radians internally.
 */

const EARTH_RADIUS_KM = 6371.0088;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

export interface LatLng {
  latitude: number;
  longitude: number;
}

/**
 * Haversine distance in kilometres between two coordinates.
 */
export function haversineDistanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Initial bearing (deg from north, clockwise) from `a` to `b`.
 */
export function bearingDeg(a: LatLng, b: LatLng): number {
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const dLng = toRad(b.longitude - a.longitude);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/**
 * Project a coordinate `distanceKm` along `bearingDeg` from `origin`.
 * Used by the JS-fallback path when the native module isn't linked so the
 * UI can still show a plausible ring of nearby points.
 */
export function destinationPoint(
  origin: LatLng,
  distanceKm: number,
  bearingDegVal: number,
): LatLng {
  const angular = distanceKm / EARTH_RADIUS_KM;
  const bearing = toRad(bearingDegVal);
  const lat1 = toRad(origin.latitude);
  const lng1 = toRad(origin.longitude);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angular) +
      Math.cos(lat1) * Math.sin(angular) * Math.cos(bearing),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(lat1),
      Math.cos(angular) - Math.sin(lat1) * Math.sin(lat2),
    );
  return { latitude: toDeg(lat2), longitude: toDeg(lng2) };
}

/**
 * Turn a bearing (0…360°) into an 8-point compass label.
 */
export function bearingToCompass(deg: number): string {
  const normalised = ((deg % 360) + 360) % 360;
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(normalised / 45) % 8];
}

/**
 * A single "known" origin the app can pretty-print without a real reverse-geo
 * call. Because native modules always return the same mock coordinate, this
 * lookup is sufficient for the demo — swap for a call to Google/Nominatim
 * (or `MKLocalSearch` / `Geocoder`) to go live.
 */
interface PlaceLabel {
  neighbourhood: string;
  city: string;
  region: string;
}

export interface KnownOrigin extends PlaceLabel {
  latitude: number;
  longitude: number;
}

export const KNOWN_ORIGINS: KnownOrigin[] = [
  {
    latitude: 12.9698,
    longitude: 77.7500,
    neighbourhood: 'Whitefield',
    city: 'Bengaluru',
    region: 'Karnataka',
  },
  
  {
    latitude: 12.9279,
    longitude: 77.6762,
    neighbourhood: 'Bellandur',
    city: 'Bengaluru',
    region: 'Karnataka',
  },
  {
    latitude: 12.9008,
    longitude: 77.6836,
    neighbourhood: 'Sarjapur Road',
    city: 'Bengaluru',
    region: 'Karnataka',
  },
  {
    latitude: 12.9784,
    longitude: 77.6408,
    neighbourhood: 'Indiranagar',
    city: 'Bengaluru',
    region: 'Karnataka',
  },
  
  {
    latitude: 12.9455,
    longitude: 77.7477,
    neighbourhood: 'Varthur',
    city: 'Bengaluru',
    region: 'Karnataka',
  },
];

/**
 * Best-effort mocked reverse-geocode. Returns the closest known place label
 * within ~2 km, or a coordinate string as fallback. Snapping keeps the label
 * stable even if the native side jitters the mock value.
 */
export function labelForCoordinates(coords: LatLng): PlaceLabel {
  let best: { origin: KnownOrigin; distance: number } | null = null;
  for (const origin of KNOWN_ORIGINS) {
    const distance = haversineDistanceKm(coords, origin);
    if (!best || distance < best.distance) best = { origin, distance };
  }
  if (best && best.distance < 2) {
    const { neighbourhood, city, region } = best.origin;
    return { neighbourhood, city, region };
  }
  return {
    neighbourhood: `${coords.latitude.toFixed(2)}°, ${coords.longitude.toFixed(2)}°`,
    city: 'Current location',
    region: '',
  };
}
