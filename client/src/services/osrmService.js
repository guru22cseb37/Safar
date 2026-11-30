import { isValidCoordinate } from '../utils/geoUtils';

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';
const roadRouteCache = new Map();
const CACHE_TTL_MS = 90 * 1000;

/**
 * Fetch real road distance and driving duration between two coordinates via OSRM.
 * Adjusts duration with a realistic city-bus stop-dwell multiplier (1.25x) or live speed.
 * Returns null safely if network or OSRM is unavailable.
 */
export async function fetchRoadRouteEstimate({
  fromLat,
  fromLng,
  toLat,
  toLng,
  liveSpeedKmh = null,
  signal,
}) {
  if (!isValidCoordinate(fromLat, fromLng) || !isValidCoordinate(toLat, toLng)) {
    return null;
  }

  const key = `${fromLat.toFixed(3)},${fromLng.toFixed(3)}->${toLat.toFixed(3)},${toLng.toFixed(3)}`;
  const cached = roadRouteCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return recomputeWithLiveSpeed(cached.data, liveSpeedKmh);
  }

  try {
    const url = `${OSRM_BASE}/${fromLng},${fromLat};${toLng},${toLat}?overview=false`;
    const res = await fetch(url, {
      signal: signal || AbortSignal.timeout(5500),
    });
    if (!res.ok) return null;

    const json = await res.json();
    const route = json?.routes?.[0];
    if (!route || typeof route.distance !== 'number') return null;

    const roadKm = route.distance / 1000;
    // Public buses make stops; apply 1.25x urban bus dwell factor over car time
    const busDurationMins = Math.max(1, Math.round((route.duration / 60) * 1.25));
    const data = {
      roadKm,
      carDurationMins: Math.max(1, Math.round(route.duration / 60)),
      busDurationMins,
      source: 'OSRM Road Network',
    };
    roadRouteCache.set(key, { ts: Date.now(), data });
    return recomputeWithLiveSpeed(data, liveSpeedKmh);
  } catch {
    return null;
  }
}

function recomputeWithLiveSpeed(data, liveSpeedKmh) {
  if (typeof liveSpeedKmh === 'number' && liveSpeedKmh >= 6) {
    const liveMinutes = Math.max(1, Math.round((data.roadKm / liveSpeedKmh) * 60));
    return {
      ...data,
      etaMins: liveMinutes,
      etaLabel: formatMins(liveMinutes),
      usingLiveSpeed: true,
    };
  }
  return {
    ...data,
    etaMins: data.busDurationMins,
    etaLabel: formatMins(data.busDurationMins),
    usingLiveSpeed: false,
  };
}

function formatMins(mins) {
  if (mins < 60) return `~${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `~${hrs} hr ${rem} min`;
}
