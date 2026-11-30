import { calculateHaversineKm, isValidCoordinate } from '../utils/geoUtils';
import { resolveRouteStops } from '../services/transitDataService';

export const DEFAULT_ACCURACY_THRESHOLD_METERS = 150;
export const STATIONARY_DISTANCE_METERS = 25;
export const STATIONARY_WINDOW_MS = 30000;
export const STALE_GPS_TIMEOUT_MS = 25000;

function getStopsForRoute(route, stopsById = null) {
  if (!route || !stopsById || stopsById.size === 0) return [];
  return resolveRouteStops(route, stopsById);
}

export function classifyGpsAccuracy(
  accuracyMeters,
  thresholdMeters = DEFAULT_ACCURACY_THRESHOLD_METERS
) {
  if (typeof accuracyMeters !== 'number' || !Number.isFinite(accuracyMeters)) {
    return 'unknown';
  }
  if (accuracyMeters <= 50) return 'good';
  if (accuracyMeters <= thresholdMeters) return 'moderate';
  return 'poor';
}

export function detectStationaryUser(
  samples,
  {
    windowMs = STATIONARY_WINDOW_MS,
    maxMovementMeters = STATIONARY_DISTANCE_METERS,
  } = {}
) {
  if (!Array.isArray(samples) || samples.length < 2) {
    return false;
  }

  const latest = samples[samples.length - 1];
  const oldestInWindow = samples.find(
    (s) => latest.timestamp - s.timestamp >= windowMs
  );

  if (!oldestInWindow) {
    return false;
  }

  const recentSamples = samples.filter(
    (s) => s.timestamp >= oldestInWindow.timestamp
  );

  for (const sample of recentSamples) {
    const km = calculateHaversineKm(
      oldestInWindow.lat,
      oldestInWindow.lng,
      sample.lat,
      sample.lng
    );
    if (km === null || km * 1000 > maxMovementMeters) {
      return false;
    }
  }

  return true;
}

export function computeRemainingDistance({
  currentCoords,
  destination,
  route = null,
  stopsById = null,
}) {
  if (
    !currentCoords ||
    !destination ||
    !isValidCoordinate(currentCoords.lat, currentCoords.lng) ||
    !isValidCoordinate(destination.lat, destination.lng)
  ) {
    return {
      straightLineKm: null,
      routeAwareKm: null,
      nearestStopIndex: -1,
      remainingStops: [],
      hasPassedRouteStop: false,
    };
  }

  const straightLineKm = calculateHaversineKm(
    currentCoords.lat,
    currentCoords.lng,
    destination.lat,
    destination.lng
  );

  if (!route) {
    return {
      straightLineKm,
      routeAwareKm: straightLineKm,
      nearestStopIndex: -1,
      remainingStops: [],
      hasPassedRouteStop: false,
    };
  }

  const routeStops = getStopsForRoute(route, stopsById);
  const destIdx = routeStops.findIndex((s) => s.id === destination.id);
  if (destIdx === -1) {
    return {
      straightLineKm,
      routeAwareKm: straightLineKm,
      nearestStopIndex: -1,
      remainingStops: [],
      hasPassedRouteStop: false,
    };
  }

  let fullNearestIdx = 0;
  let fullNearestDistKm = Infinity;
  for (let i = 0; i < routeStops.length; i += 1) {
    const d = calculateHaversineKm(
      currentCoords.lat,
      currentCoords.lng,
      routeStops[i].lat,
      routeStops[i].lng
    );
    if (d !== null && d < fullNearestDistKm) {
      fullNearestDistKm = d;
      fullNearestIdx = i;
    }
  }

  if (
    fullNearestIdx > destIdx &&
    fullNearestDistKm <= 1.0 &&
    straightLineKm !== null &&
    straightLineKm > 0.35
  ) {
    return {
      straightLineKm,
      routeAwareKm: straightLineKm,
      nearestStopIndex: fullNearestIdx,
      remainingStops: [],
      hasPassedRouteStop: true,
    };
  }

  let nearestIdx = 0;
  let nearestDistKm = Infinity;
  for (let i = 0; i <= destIdx; i += 1) {
    const d = calculateHaversineKm(
      currentCoords.lat,
      currentCoords.lng,
      routeStops[i].lat,
      routeStops[i].lng
    );
    if (d !== null && d < nearestDistKm) {
      nearestDistKm = d;
      nearestIdx = i;
    }
  }

  if (nearestDistKm > 2.5) {
    return {
      straightLineKm,
      routeAwareKm: straightLineKm,
      nearestStopIndex: -1,
      remainingStops: routeStops.slice(0, destIdx + 1),
      hasPassedRouteStop: false,
    };
  }

  const nextStopIdx = Math.min(nearestIdx + 1, destIdx);
  let routeAwareKm = calculateHaversineKm(
    currentCoords.lat,
    currentCoords.lng,
    routeStops[nextStopIdx].lat,
    routeStops[nextStopIdx].lng
  );

  if (routeAwareKm === null) {
    routeAwareKm = straightLineKm;
  } else {
    for (let i = nextStopIdx; i < destIdx; i += 1) {
      const seg = calculateHaversineKm(
        routeStops[i].lat,
        routeStops[i].lng,
        routeStops[i + 1].lat,
        routeStops[i + 1].lng
      );
      if (seg !== null) routeAwareKm += seg;
    }
  }

  return {
    straightLineKm,
    routeAwareKm,
    nearestStopIndex: nearestIdx,
    remainingStops: routeStops.slice(nearestIdx, destIdx + 1),
    hasPassedRouteStop: false,
  };
}

export function computeJourneyProgress(initialDistanceKm, remainingDistanceKm) {
  if (
    typeof initialDistanceKm !== 'number' ||
    typeof remainingDistanceKm !== 'number' ||
    initialDistanceKm <= 0
  ) {
    return 0;
  }
  const covered = initialDistanceKm - remainingDistanceKm;
  const pct = (covered / initialDistanceKm) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function buildSimulationWaypoints({
  origin,
  destination,
  route = null,
  stopsById = null,
  stepsPerSegment = 4,
  includeOvershoot = false,
}) {
  if (!destination || !isValidCoordinate(destination.lat, destination.lng)) {
    return [];
  }

  let anchors = [];
  if (route) {
    const routeStops = getStopsForRoute(route, stopsById);
    const destIdx = routeStops.findIndex((s) => s.id === destination.id);
    if (destIdx >= 0) {
      const startIdx =
        origin && !origin.isGps
          ? Math.max(
              0,
              routeStops.findIndex((s) => s.id === origin.id)
            )
          : 0;
      const endIdx =
        includeOvershoot && destIdx + 1 < routeStops.length
          ? destIdx + 1
          : destIdx;
      anchors = routeStops.slice(
        startIdx <= destIdx ? startIdx : 0,
        endIdx + 1
      );
    }
  }

  if (anchors.length < 2) {
    const startPoint =
      origin && isValidCoordinate(origin.lat, origin.lng)
        ? { lat: origin.lat, lng: origin.lng }
        : {
            lat: destination.lat + 0.055,
            lng: destination.lng - 0.035,
          };
    anchors = [startPoint, { lat: destination.lat, lng: destination.lng }];
    if (includeOvershoot) {
      anchors.push({
        lat: destination.lat - 0.02,
        lng: destination.lng + 0.015,
      });
    }
  } else if (includeOvershoot && anchors[anchors.length - 1].id === destination.id) {
    anchors.push({
      lat: destination.lat - 0.02,
      lng: destination.lng + 0.015,
    });
  }

  const points = [];
  for (let i = 0; i < anchors.length - 1; i += 1) {
    const a = anchors[i];
    const b = anchors[i + 1];
    for (let step = 0; step < stepsPerSegment; step += 1) {
      const t = step / stepsPerSegment;
      points.push({
        lat: a.lat + (b.lat - a.lat) * t,
        lng: a.lng + (b.lng - a.lng) * t,
      });
    }
  }
  const last = anchors[anchors.length - 1];
  points.push({ lat: last.lat, lng: last.lng });
  return points;
}
