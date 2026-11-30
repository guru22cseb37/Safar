export const CATEGORY_LABELS = {
  all: 'All Categories',
  bus_stop: 'Bus Stop',
  railway: 'Railway Station',
  airport: 'Airport',
  hospital: 'Hospital',
  college: 'College',
  landmark: 'Landmark',
  area: 'Area',
  city: 'City / Town',
  custom_pin: 'Custom Map Pin',
};

/**
 * Validate geographic coordinates safely.
 */
export function isValidCoordinate(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Compute straight-line distance in kilometres using the Haversine formula.
 * Returns null if coordinates are invalid.
 */
export function calculateHaversineKm(lat1, lng1, lat2, lng2) {
  if (!isValidCoordinate(lat1, lng1) || !isValidCoordinate(lat2, lng2)) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Format distance cleanly for Indian passenger screens.
 */
export function formatDistanceLabel(km) {
  if (typeof km !== 'number' || !Number.isFinite(km) || km < 0) {
    return 'Distance unavailable';
  }
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

/**
 * Calculate live speed in km/h from consecutive GPS samples when hardware speed
 * is unavailable, or use hardware speedMps directly. Returns null if stationary/unknown.
 */
export function estimateLiveSpeedKmh(samples, latestCoords) {
  if (
    latestCoords &&
    typeof latestCoords.speedMps === 'number' &&
    Number.isFinite(latestCoords.speedMps) &&
    latestCoords.speedMps >= 1.0
  ) {
    return latestCoords.speedMps * 3.6;
  }

  if (!Array.isArray(samples) || samples.length < 2) return null;
  const latest = samples[samples.length - 1];
  const prev = samples[samples.length - 2];
  const dtHours = (latest.timestamp - prev.timestamp) / 3600000;
  if (dtHours <= 0 || dtHours > 0.05) return null;

  const distKm = calculateHaversineKm(prev.lat, prev.lng, latest.lat, latest.lng);
  const accuracyKm =
    typeof latestCoords?.accuracyMeters === 'number' &&
    Number.isFinite(latestCoords.accuracyMeters)
      ? (latestCoords.accuracyMeters * 1.2) / 1000
      : 0;
  const minRealMoveKm = Math.max(0.025, accuracyKm);
  if (distKm === null || distKm < minRealMoveKm) return null;

  const kmh = distKm / dtHours;
  return kmh >= 4 && kmh <= 110 ? kmh : null;
}

/**
 * Format honest live ETA from remaining distance and observed GPS speed.
 */
export function formatLiveEta(remainingKm, speedKmh) {
  if (
    typeof remainingKm !== 'number' ||
    typeof speedKmh !== 'number' ||
    speedKmh < 4
  ) {
    return null;
  }
  const minutes = Math.round((remainingKm / speedKmh) * 60);
  if (minutes < 1) return '< 1 min';
  if (minutes < 60) return `~${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const remMins = minutes % 60;
  return `~${hrs} hr ${remMins} min`;
}

const COMPASS_DIRS = [
  'North',
  'North-East',
  'East',
  'South-East',
  'South',
  'South-West',
  'West',
  'North-West',
];

/**
 * Compute human-readable 8-point compass direction from point 1 to point 2.
 */
export function calculateCompassBearing(lat1, lng1, lat2, lng2) {
  if (!isValidCoordinate(lat1, lng1) || !isValidCoordinate(lat2, lng2)) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const toDeg = (rad) => (rad * 180) / Math.PI;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;
  const idx = Math.round(bearing / 45) % 8;
  return COMPASS_DIRS[idx];
}

/**
 * Estimate walking time in minutes at ~4.5 km/h pedestrian pace.
 */
export function estimateWalkingMinutes(distanceKm) {
  if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm) || distanceKm < 0) {
    return null;
  }
  return Math.max(1, Math.round((distanceKm / 4.5) * 60));
}
