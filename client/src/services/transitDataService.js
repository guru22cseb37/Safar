import {
  CATEGORY_LABELS,
  calculateHaversineKm,
  isValidCoordinate,
} from '../utils/geoUtils';

const ADMIN_IMPORTS_KEY = 'safar_admin_imported_datasets_v1';

export const INDIA_CITIES = [
  {
    id: 'chennai',
    name: 'Chennai',
    stateCode: 'TN',
    state: 'Tamil Nadu',
    agency: 'MTC Chennai',
    datasetUrl: '/data/cities/chennai.gtfs.json',
    center: [13.06, 80.22],
    status: 'active',
  },
  { id: 'madurai', name: 'Madurai', stateCode: 'TN', state: 'Tamil Nadu', status: 'planned' },
  { id: 'coimbatore', name: 'Coimbatore', stateCode: 'TN', state: 'Tamil Nadu', status: 'planned' },
  { id: 'trichy', name: 'Trichy', stateCode: 'TN', state: 'Tamil Nadu', status: 'planned' },
  { id: 'bengaluru', name: 'Bengaluru', stateCode: 'KA', state: 'Karnataka', status: 'planned' },
  { id: 'hyderabad', name: 'Hyderabad', stateCode: 'TS', state: 'Telangana', status: 'planned' },
  { id: 'mumbai', name: 'Mumbai', stateCode: 'MH', state: 'Maharashtra', status: 'planned' },
  { id: 'delhi', name: 'Delhi', stateCode: 'DL', state: 'Delhi', status: 'planned' },
  { id: 'kochi', name: 'Kochi', stateCode: 'KL', state: 'Kerala', status: 'planned' },
  { id: 'kolkata', name: 'Kolkata', stateCode: 'WB', state: 'West Bengal', status: 'planned' },
];

export function hydrateCityDataset(payload) {
  if (!payload || !Array.isArray(payload.stops)) {
    return { stops: [], routes: [], metadata: null };
  }

  const meta = payload.metadata || {};
  const cityName = payload.city?.name || 'Unknown City';
  const stateName = payload.state?.name || 'India';
  const agencyName =
    payload.agency?.shortName || payload.agency?.name || 'Public Transit';
  const dataSource = meta.dataSource || 'GTFS Dataset';
  const dataQuality = meta.dataQuality || 'gtfs-verified';
  const lastUpdated = meta.lastUpdated || new Date().toISOString();

  const stops = [];
  for (const s of payload.stops) {
    const lat = Number(s.lat);
    const lng = Number(s.lng);
    if (!s.id || !s.name || !isValidCoordinate(lat, lng)) continue;

    stops.push({
      id: String(s.id),
      stopId: String(s.stopId || s.id),
      name: String(s.name),
      localName: s.localName,
      area: s.area || cityName,
      city: s.city || cityName,
      state: s.state || stateName,
      category: s.category || 'bus_stop',
      lat,
      lng,
      routeIds: Array.isArray(s.routeIds) ? s.routeIds : [],
      dataSource: s.dataSource || dataSource,
      dataQuality: s.dataQuality || dataQuality,
      lastUpdated: s.lastUpdated || lastUpdated,
      isDemo: false,
    });
  }

  const routes = Array.isArray(payload.routes)
    ? payload.routes.map((r) => ({
        id: String(r.id),
        routeNumber: String(r.routeNumber || r.id),
        name: String(r.name || ''),
        direction: String(r.direction || r.name || ''),
        city: r.city || cityName,
        agency: r.agency || agencyName,
        stopIds: Array.isArray(r.stopIds) ? r.stopIds.map(String) : [],
        sampleTripStart: r.sampleTripStart || null,
        sampleTripEnd: r.sampleTripEnd || null,
        dataSource: r.dataSource || dataSource,
        dataQuality: r.dataQuality || dataQuality,
        lastUpdated: r.lastUpdated || lastUpdated,
        isDemo: false,
      }))
    : [];

  return {
    stops,
    routes,
    metadata: {
      cityName,
      stateName,
      agencyName,
      dataSource,
      dataQuality,
      lastUpdated,
      stopCount: stops.length,
      routeCount: routes.length,
      isDemo: false,
    },
  };
}

export async function fetchCityDataset(cityId = 'chennai') {
  const cityEntry = INDIA_CITIES.find((c) => c.id === cityId);
  if (!cityEntry || !cityEntry.datasetUrl) {
    return null;
  }

  const response = await fetch(cityEntry.datasetUrl);
  if (!response.ok) {
    throw new Error(
      `Failed to load ${cityEntry.name} transit data (HTTP ${response.status})`
    );
  }
  const json = await response.json();
  return hydrateCityDataset(json);
}

export function parseGtfsStopsCsv(
  csvText,
  {
    city = 'Custom City',
    state = 'India',
    dataSource = 'Admin GTFS CSV Import',
  } = {}
) {
  const lines = (csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one stop row.');
  }

  const splitRow = (line) => {
    const out = [];
    let cur = '';
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') quoted = !quoted;
      else if (ch === ',' && !quoted) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const idIdx = headers.indexOf('stop_id');
  const nameIdx = headers.indexOf('stop_name');
  const latIdx = headers.indexOf('stop_lat');
  const lngIdx = headers.indexOf('stop_lon');

  if (nameIdx === -1 || latIdx === -1 || lngIdx === -1) {
    throw new Error(
      'Invalid GTFS stops.txt header. Required columns: stop_name, stop_lat, stop_lon (and optional stop_id).'
    );
  }

  const nowIso = new Date().toISOString();
  const stops = [];
  let skipped = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitRow(lines[i]);
    const stopId = idIdx >= 0 && cols[idIdx] ? cols[idIdx] : `csv-${i}`;
    const name = cols[nameIdx];
    const lat = Number(cols[latIdx]);
    const lng = Number(cols[lngIdx]);

    if (!name || !isValidCoordinate(lat, lng)) {
      skipped += 1;
      continue;
    }

    stops.push({
      id: `admin-${city.toLowerCase().replace(/\s+/g, '-')}-${stopId}`,
      stopId,
      name,
      area: city,
      city,
      state,
      category: 'bus_stop',
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      routeIds: [],
      dataSource,
      dataQuality: 'admin-imported',
      lastUpdated: nowIso,
      isDemo: false,
    });
  }

  if (stops.length === 0) {
    throw new Error('No valid stop rows found in CSV.');
  }

  return { stops, skipped, dataSource, city, state, lastUpdated: nowIso };
}

export function getStoredAdminImports() {
  try {
    const raw = window.localStorage.getItem(ADMIN_IMPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAdminImportStops(newStops) {
  const existing = getStoredAdminImports();
  const map = new Map(existing.map((s) => [s.id, s]));
  for (const stop of newStops) {
    map.set(stop.id, stop);
  }
  const merged = Array.from(map.values());
  try {
    window.localStorage.setItem(ADMIN_IMPORTS_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
  return merged;
}

export function clearAdminImportStops() {
  try {
    window.localStorage.removeItem(ADMIN_IMPORTS_KEY);
  } catch {
    // Ignore errors
  }
  return [];
}

/**
 * Derive busiest real transit hubs directly from GTFS route connectivity.
 */
export function getPopularTransitHubs(allStops, limit = 6) {
  if (!Array.isArray(allStops) || allStops.length === 0) return [];
  return [...allStops]
    .sort((a, b) => (b.routeIds?.length || 0) - (a.routeIds?.length || 0))
    .slice(0, limit);
}

export function searchTransitStops(
  allStops,
  query,
  { category = 'all', city = 'all', limit = 30 } = {}
) {
  const normalized = (query || '').trim().toLowerCase();
  const matches = [];

  for (const item of allStops) {
    if (category !== 'all' && item.category !== category) continue;
    if (city !== 'all' && item.city !== city) continue;

    if (!normalized) {
      matches.push(item);
      if (matches.length >= limit) break;
      continue;
    }

    const nameLower = item.name.toLowerCase();
    const localLower = (item.localName || '').toLowerCase();
    const areaLower = (item.area || '').toLowerCase();
    const cityLower = (item.city || '').toLowerCase();
    const catLower = (CATEGORY_LABELS[item.category] || '').toLowerCase();

    if (
      nameLower.includes(normalized) ||
      localLower.includes(normalized) ||
      areaLower.includes(normalized) ||
      cityLower.includes(normalized) ||
      catLower.includes(normalized)
    ) {
      matches.push(item);
    }
  }

  if (!normalized) return matches.slice(0, limit);

  matches.sort((a, b) => {
    const aStarts = a.name.toLowerCase().startsWith(normalized) ? 0 : 1;
    const bStarts = b.name.toLowerCase().startsWith(normalized) ? 0 : 1;
    if (aStarts !== bStarts) return aStarts - bStarts;
    return (b.routeIds?.length || 0) - (a.routeIds?.length || 0);
  });

  return matches.slice(0, limit);
}

export function findTransitRoutes(
  allRoutes,
  originStopId,
  destinationStopId,
  limit = 20
) {
  if (!destinationStopId || !Array.isArray(allRoutes)) return [];

  const matches = [];
  for (const route of allRoutes) {
    const destIdx = route.stopIds.indexOf(destinationStopId);
    if (destIdx === -1) continue;

    if (!originStopId || originStopId === 'gps-current') {
      matches.push(route);
    } else {
      const originIdx = route.stopIds.indexOf(originStopId);
      if (originIdx !== -1 && originIdx < destIdx) {
        matches.push(route);
      }
    }

    if (matches.length >= limit) break;
  }

  return matches;
}

/**
 * Find 1-transfer bus journeys (Route A -> Transfer Hub -> Route B) when
 * no direct route connects originStopId and destinationStopId.
 */
export function findTransferRoutes(
  allRoutes,
  stopsById,
  originStopId,
  destinationStopId,
  maxResults = 4
) {
  if (
    !originStopId ||
    originStopId === 'gps-current' ||
    !destinationStopId ||
    originStopId === destinationStopId ||
    !Array.isArray(allRoutes) ||
    !stopsById
  ) {
    return [];
  }

  // Map transferStopId -> first eligible leg-1 route reaching it after originStopId
  const transferReach = new Map();
  for (const rA of allRoutes) {
    const oIdx = rA.stopIds.indexOf(originStopId);
    if (oIdx === -1) continue;
    for (let i = oIdx + 1; i < rA.stopIds.length; i += 1) {
      const midId = rA.stopIds[i];
      if (midId === destinationStopId) continue;
      if (!transferReach.has(midId)) {
        transferReach.set(midId, { route: rA, stopsLeg1: i - oIdx });
      }
    }
  }

  if (transferReach.size === 0) return [];

  const options = [];
  const seenPairs = new Set();

  for (const rB of allRoutes) {
    const dIdx = rB.stopIds.indexOf(destinationStopId);
    if (dIdx <= 0) continue;

    for (let j = dIdx - 1; j >= 0; j -= 1) {
      const midId = rB.stopIds[j];
      const leg1 = transferReach.get(midId);
      if (!leg1) continue;
      if (leg1.route.id === rB.id) continue;

      const pairKey = `${leg1.route.routeNumber}=>${midId}=>${rB.routeNumber}`;
      if (seenPairs.has(pairKey)) continue;

      const transferStop = stopsById.get(midId);
      if (!transferStop) continue;

      seenPairs.add(pairKey);
      options.push({
        id: `xfer-${leg1.route.id}-${midId}-${rB.id}`,
        firstRoute: leg1.route,
        secondRoute: rB,
        transferStop,
        totalStops: leg1.stopsLeg1 + (dIdx - j),
      });
      break;
    }
  }

  options.sort((a, b) => a.totalStops - b.totalStops);
  return options.slice(0, maxResults);
}

export function resolveRouteStops(route, stopsById) {
  if (!route || !Array.isArray(route.stopIds) || !stopsById) return [];
  return route.stopIds
    .map((id, idx) => {
      const st = stopsById.get(id);
      return st ? { ...st, sequence: idx + 1 } : null;
    })
    .filter(Boolean);
}

export function getTransitUpcomingStops(
  route,
  stopsById,
  originStopId,
  destinationStopId
) {
  const allStops = resolveRouteStops(route, stopsById);
  const destIdx = allStops.findIndex((s) => s.id === destinationStopId);
  if (destIdx === -1) return allStops;

  const originIdx =
    originStopId && originStopId !== 'gps-current'
      ? allStops.findIndex((s) => s.id === originStopId)
      : 0;

  const startIdx = originIdx >= 0 && originIdx < destIdx ? originIdx : 0;
  return allStops.slice(startIdx, destIdx + 1);
}

export function calculateTransitRouteDistanceKm(
  route,
  stopsById,
  originStopId,
  destinationStopId
) {
  const segmentStops = getTransitUpcomingStops(
    route,
    stopsById,
    originStopId,
    destinationStopId
  );
  if (segmentStops.length < 2) return null;

  let totalKm = 0;
  for (let i = 0; i < segmentStops.length - 1; i += 1) {
    const seg = calculateHaversineKm(
      segmentStops[i].lat,
      segmentStops[i].lng,
      segmentStops[i + 1].lat,
      segmentStops[i + 1].lng
    );
    if (seg === null) return null;
    totalKm += seg;
  }
  return totalKm;
}

export function getNearbyStops(allStops, lat, lng, limit = 45) {
  if (!isValidCoordinate(lat, lng)) {
    return allStops.slice(0, limit);
  }
  return allStops
    .map((stop) => ({
      stop,
      distKm: calculateHaversineKm(lat, lng, stop.lat, stop.lng) ?? Infinity,
    }))
    .sort((a, b) => a.distKm - b.distKm)
    .slice(0, limit)
    .map((entry) => entry.stop);
}
