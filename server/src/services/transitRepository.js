import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDatabaseConnected } from '../config/db.js';
import { City } from '../models/City.js';
import { Stop } from '../models/Stop.js';
import { Route } from '../models/Route.js';
import {
  calculateHaversineKm,
  escapeRegex,
  isValidCoordinate,
} from '../utils/validators.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHENNAI_JSON_PATH = path.resolve(
  __dirname,
  '../../../client/public/data/cities/chennai.gtfs.json'
);

const OVERPASS_ENDPOINTS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];
const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const nearbyOsmCache = new Map();
const OSM_CACHE_TTL_MS = 5 * 60 * 1000;

const PLANNED_CITIES = [
  { cityId: 'chennai', name: 'Chennai', stateCode: 'TN', state: 'Tamil Nadu', isActive: true },
  { cityId: 'madurai', name: 'Madurai', stateCode: 'TN', state: 'Tamil Nadu', isActive: false },
  { cityId: 'coimbatore', name: 'Coimbatore', stateCode: 'TN', state: 'Tamil Nadu', isActive: false },
  { cityId: 'trichy', name: 'Trichy', stateCode: 'TN', state: 'Tamil Nadu', isActive: false },
  { cityId: 'bengaluru', name: 'Bengaluru', stateCode: 'KA', state: 'Karnataka', isActive: false },
  { cityId: 'hyderabad', name: 'Hyderabad', stateCode: 'TS', state: 'Telangana', isActive: false },
  { cityId: 'mumbai', name: 'Mumbai', stateCode: 'MH', state: 'Maharashtra', isActive: false },
  { cityId: 'delhi', name: 'Delhi', stateCode: 'DL', state: 'Delhi', isActive: false },
  { cityId: 'kochi', name: 'Kochi', stateCode: 'KL', state: 'Kerala', isActive: false },
  { cityId: 'kolkata', name: 'Kolkata', stateCode: 'WB', state: 'West Bengal', isActive: false },
];

let fallbackCache = null;

export function loadLocalFallbackDataset() {
  if (fallbackCache) return fallbackCache;

  if (!fs.existsSync(CHENNAI_JSON_PATH)) {
    fallbackCache = {
      metadata: {
        dataSource: 'Unavailable',
        stopCount: 0,
        routeCount: 0,
      },
      stops: [],
      routes: [],
      stopsById: new Map(),
    };
    return fallbackCache;
  }

  const raw = JSON.parse(fs.readFileSync(CHENNAI_JSON_PATH, 'utf8'));
  const meta = raw.metadata || {};
  const cityName = raw.city?.name || 'Chennai';
  const stateName = raw.state?.name || 'Tamil Nadu';
  const agencyName = raw.agency?.shortName || 'MTC Chennai';

  const stops = (raw.stops || []).map((s) => ({
    id: s.id,
    stopId: s.stopId || s.id,
    name: s.name,
    area: s.area || 'Chennai Metro',
    cityId: 'chennai',
    city: cityName,
    stateCode: 'TN',
    state: stateName,
    category: 'bus_stop',
    lat: s.lat,
    lng: s.lng,
    routeIds: s.routeIds || [],
    dataSource: meta.dataSource || 'MTC Chennai GTFS',
    dataQuality: meta.dataQuality || 'gtfs-verified',
    lastUpdated: meta.lastUpdated,
    isDemo: false,
  }));

  const routes = (raw.routes || []).map((r) => ({
    id: r.id,
    routeId: r.id,
    routeNumber: r.routeNumber,
    name: r.name,
    direction: r.direction,
    cityId: 'chennai',
    city: cityName,
    agency: agencyName,
    stopIds: r.stopIds || [],
    dataSource: meta.dataSource || 'MTC Chennai GTFS',
    dataQuality: meta.dataQuality || 'gtfs-verified',
    lastUpdated: meta.lastUpdated,
    isDemo: false,
  }));

  fallbackCache = {
    metadata: meta,
    stops,
    routes,
    stopsById: new Map(stops.map((s) => [s.id, s])),
  };
  return fallbackCache;
}

async function fetchNominatimNearbyBusStops({ lat, lng, safeRadius }) {
  const dLat = Math.max(0.015, safeRadius / 111000);
  const cosLat = Math.max(0.25, Math.cos((lat * Math.PI) / 180));
  const dLng = Math.max(0.015, safeRadius / (111000 * cosLat));
  const viewbox = [
    (lng - dLng).toFixed(5),
    (lat + dLat).toFixed(5),
    (lng + dLng).toFixed(5),
    (lat - dLat).toFixed(5),
  ].join(',');

  const queries = ['bus stop', 'bus station'];
  const responses = await Promise.allSettled(
    queries.map(async (q) => {
      const params = new URLSearchParams({
        q,
        countrycodes: 'in',
        format: 'jsonv2',
        addressdetails: '1',
        bounded: '1',
        viewbox,
        limit: q === 'bus stop' ? '25' : '10',
      });
      const res = await fetch(`${NOMINATIM_SEARCH_URL}?${params.toString()}`, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SafarTransitApp/1.0 (https://safar.india)',
        },
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) {
        throw new Error(`Nominatim HTTP ${res.status}`);
      }
      return res.json();
    })
  );

  const stops = [];
  const seen = new Set();
  const maxKm = safeRadius / 1000 + 0.5;

  for (const result of responses) {
    if (result.status !== 'fulfilled' || !Array.isArray(result.value)) continue;
    for (const item of result.value) {
      const sLat = Number(item.lat);
      const sLng = Number(item.lon);
      if (!isValidCoordinate(sLat, sLng)) continue;

      const distKm = calculateHaversineKm(lat, lng, sLat, sLng);
      if (distKm > maxKm) continue;

      const osmType = item.osm_type || 'node';
      const id = `osm-${osmType}-${item.osm_id || item.place_id}`;
      if (seen.has(id)) continue;
      seen.add(id);

      const addr = item.address || {};
      const city =
        addr.city || addr.town || addr.state_district || addr.county || 'India';
      const area =
        addr.suburb || addr.neighbourhood || addr.road || city || 'OpenStreetMap';
      const rawName = (item.name || '').trim();
      const fallbackTitle = (item.display_name || '').split(',')[0].trim();
      const name = rawName || fallbackTitle || 'Bus Stop';

      stops.push({
        id,
        stopId: id,
        name,
        area,
        city,
        state: addr.state || 'India',
        category: 'bus_stop',
        lat: Number(sLat.toFixed(6)),
        lng: Number(sLng.toFixed(6)),
        routeIds: [],
        distanceKm: distKm,
        dataSource: 'OpenStreetMap Live',
        dataQuality: 'osm-live',
        isDemo: false,
      });
    }
  }

  return stops;
}

/**
 * Query OpenStreetMap (Overpass + Nominatim viewbox fallback) for real physical
 * bus stops & bus stations around any coordinate across India.
 */
export async function fetchOverpassNearbyBusStops({
  lat,
  lng,
  radiusMeters = 2500,
  limit = 25,
}) {
  const safeRadius = Math.min(Math.max(Number(radiusMeters) || 2500, 300), 5000);
  const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)},${safeRadius}`;
  const cached = nearbyOsmCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < OSM_CACHE_TTL_MS) {
    return cached.stops.slice(0, limit);
  }

  const query = `
[out:json][timeout:4];
(
  node[highway=bus_stop](around:${safeRadius},${lat},${lng});
  node[amenity=bus_station](around:${safeRadius},${lat},${lng});
);
out 40;
`;

  const overpassPromise = Promise.any(
    OVERPASS_ENDPOINTS.map(async (endpoint) => {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'SafarTransitApp/1.0',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    })
  );

  const [overpassRes, nominatimRes] = await Promise.allSettled([
    overpassPromise,
    fetchNominatimNearbyBusStops({ lat, lng, safeRadius }),
  ]);

  const seenIds = new Set();
  const stops = [];

  if (
    overpassRes.status === 'fulfilled' &&
    overpassRes.value &&
    Array.isArray(overpassRes.value.elements)
  ) {
    for (const el of overpassRes.value.elements) {
      const sLat = el.type === 'node' ? el.lat : el.center?.lat;
      const sLng = el.type === 'node' ? el.lon : el.center?.lon;
      if (!isValidCoordinate(sLat, sLng)) continue;

      const id = `osm-${el.type}-${el.id}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const tags = el.tags || {};
      const name =
        (tags.name || tags['name:en'] || tags.operator || '').trim() ||
        (tags.amenity === 'bus_station' ? 'Bus Station' : 'Bus Stop');
      const distKm = calculateHaversineKm(lat, lng, sLat, sLng);

      stops.push({
        id,
        stopId: id,
        name,
        localName: tags['name:ta'] || tags['name:hi'] || undefined,
        area: tags['addr:suburb'] || tags['addr:city'] || 'OpenStreetMap',
        city: tags['addr:city'] || tags['addr:town'] || 'India',
        state: tags['addr:state'] || 'India',
        category: 'bus_stop',
        lat: Number(sLat.toFixed(6)),
        lng: Number(sLng.toFixed(6)),
        routeIds: [],
        distanceKm: distKm,
        dataSource: 'OpenStreetMap Live',
        dataQuality: 'osm-live',
        isDemo: false,
      });
    }
  }

  if (nominatimRes.status === 'fulfilled' && Array.isArray(nominatimRes.value)) {
    for (const nStop of nominatimRes.value) {
      if (seenIds.has(nStop.id)) continue;
      const nearDuplicate = stops.some(
        (existing) =>
          calculateHaversineKm(existing.lat, existing.lng, nStop.lat, nStop.lng) < 0.04
      );
      if (nearDuplicate) continue;
      seenIds.add(nStop.id);
      stops.push(nStop);
    }
  }

  if (stops.length === 0) {
    return [];
  }

  stops.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  nearbyOsmCache.set(cacheKey, { ts: Date.now(), stops });

  // Organically cache verified OpenStreetMap stops into MongoDB Atlas so
  // subsequent lookups in this Indian city respond in <50ms.
  if (isDatabaseConnected() && stops.length > 0) {
    const ops = stops.slice(0, 30).map((s) => ({
      updateOne: {
        filter: { stopId: s.stopId },
        update: {
          $setOnInsert: {
            stopId: s.stopId,
            externalStopId: s.stopId,
            name: s.name,
            localName: s.localName,
            area: s.area,
            cityId: s.city.toLowerCase().replace(/\s+/g, '-'),
            city: s.city,
            stateCode: 'IN',
            state: s.state,
            category: 'bus_stop',
            lat: s.lat,
            lng: s.lng,
            location: { type: 'Point', coordinates: [s.lng, s.lat] },
            routeIds: [],
            dataSource: 'OpenStreetMap Live',
            dataQuality: 'community-verified',
            isDemo: false,
            lastUpdated: new Date(),
          },
        },
        upsert: true,
      },
    }));
    Stop.bulkWrite(ops).catch(() => {});
  }

  return stops.slice(0, limit);
}

export async function listCities() {
  if (isDatabaseConnected()) {
    const dbCities = await City.find().sort({ isActive: -1, name: 1 }).lean();
    if (dbCities.length > 0) return dbCities;
  }
  const fallback = loadLocalFallbackDataset();
  return PLANNED_CITIES.map((c) => ({
    ...c,
    dataSource: c.isActive ? fallback.metadata.dataSource : 'OpenStreetMap Live',
    stopCount: c.isActive ? fallback.stops.length : 0,
    routeCount: c.isActive ? fallback.routes.length : 0,
  }));
}

export async function searchStops({ query = '', city = '', limit = 25 }) {
  const q = String(query).trim();
  const cityFilter = String(city).trim().toLowerCase();

  if (isDatabaseConnected()) {
    const filter = {};
    if (cityFilter && cityFilter !== 'all') {
      filter.cityId = cityFilter;
    }
    if (q) {
      filter.name = { $regex: escapeRegex(q), $options: 'i' };
    }
    return Stop.find(filter).limit(limit).lean();
  }

  const { stops } = loadLocalFallbackDataset();
  const qLower = q.toLowerCase();
  const matches = [];
  for (const s of stops) {
    if (cityFilter && cityFilter !== 'all' && s.cityId !== cityFilter) continue;
    if (!qLower || s.name.toLowerCase().includes(qLower)) {
      matches.push(s);
      if (matches.length >= limit) break;
    }
  }
  return matches;
}

export async function findNearbyStops({
  lat,
  lng,
  radiusMeters = 2500,
  limit = 25,
  allowOsmFallback = true,
}) {
  if (!isValidCoordinate(lat, lng)) {
    throw Object.assign(new Error('Invalid lat/lng coordinates'), {
      statusCode: 400,
    });
  }

  let localStops = [];

  if (isDatabaseConnected()) {
    const dbDocs = await Stop.find({
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: Math.min(radiusMeters, 15000),
        },
      },
    })
      .limit(limit)
      .lean();

    localStops = dbDocs.map((s) => ({
      ...s,
      id: s.stopId || String(s._id),
      distanceKm: calculateHaversineKm(lat, lng, s.lat, s.lng),
    }));
  } else {
    const { stops } = loadLocalFallbackDataset();
    const maxKm = Math.min(radiusMeters, 15000) / 1000;
    localStops = stops
      .map((s) => ({
        ...s,
        distanceKm: calculateHaversineKm(lat, lng, s.lat, s.lng),
      }))
      .filter((s) => s.distanceKm !== null && s.distanceKm <= maxKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);
  }

  // Pan-India expansion: if local/MongoDB GTFS stops are sparse (< 3 within radius),
  // query live OpenStreetMap Overpass API around the user's coordinates.
  if (allowOsmFallback && localStops.length < 3) {
    const osmStops = await fetchOverpassNearbyBusStops({
      lat,
      lng,
      radiusMeters,
      limit,
    });
    if (osmStops.length > 0) {
      const merged = [...localStops];
      const existingNames = new Set(
        localStops.map((s) => s.name.toLowerCase())
      );
      for (const os of osmStops) {
        if (!existingNames.has(os.name.toLowerCase())) {
          merged.push(os);
        }
      }
      merged.sort(
        (a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
      );
      return {
        source: localStops.length > 0 ? 'hybrid' : 'openstreetmap-live',
        stops: merged.slice(0, limit),
      };
    }
  }

  return {
    source: isDatabaseConnected() ? 'mongodb' : 'gtfs-local',
    stops: localStops,
  };
}

export async function findRoutes({
  originStopId = '',
  destinationStopId = '',
  routeNumber = '',
  limit = 20,
}) {
  if (isDatabaseConnected()) {
    const filter = {};
    if (destinationStopId) filter.stopIds = destinationStopId;
    if (routeNumber) {
      filter.routeNumber = {
        $regex: `^${escapeRegex(routeNumber)}`,
        $options: 'i',
      };
    }
    const docs = await Route.find(filter).limit(limit * 3).lean();

    if (!originStopId) return docs.slice(0, limit);
    return docs
      .filter((r) => {
        const oIdx = r.stopIds.indexOf(originStopId);
        const dIdx = r.stopIds.indexOf(destinationStopId);
        return oIdx !== -1 && dIdx !== -1 && oIdx < dIdx;
      })
      .slice(0, limit);
  }

  const { routes } = loadLocalFallbackDataset();
  const rnLower = String(routeNumber).trim().toLowerCase();
  const matches = [];
  for (const r of routes) {
    if (rnLower && !r.routeNumber.toLowerCase().startsWith(rnLower)) continue;
    if (destinationStopId) {
      const dIdx = r.stopIds.indexOf(destinationStopId);
      if (dIdx === -1) continue;
      if (originStopId) {
        const oIdx = r.stopIds.indexOf(originStopId);
        if (oIdx === -1 || oIdx >= dIdx) continue;
      }
    }
    matches.push(r);
    if (matches.length >= limit) break;
  }
  return matches;
}

export async function importStopsBatch(stopsInput) {
  const validStops = [];
  let skipped = 0;

  for (const item of stopsInput) {
    const lat = Number(item.lat);
    const lng = Number(item.lng);
    if (!item.name || !isValidCoordinate(lat, lng)) {
      skipped += 1;
      continue;
    }

    const cityName = String(item.city || 'Custom City').trim();
    const cityId = String(
      item.cityId || cityName.toLowerCase().replace(/\s+/g, '-')
    );
    const stopId = String(
      item.stopId || `${cityId}-${Date.now()}-${validStops.length}`
    );

    validStops.push({
      stopId,
      name: String(item.name).trim(),
      area: String(item.area || cityName).trim(),
      cityId,
      city: cityName,
      stateCode: String(item.stateCode || 'IN').toUpperCase(),
      state: String(item.state || 'India').trim(),
      category: item.category || 'bus_stop',
      lat,
      lng,
      location: { type: 'Point', coordinates: [lng, lat] },
      dataSource: String(item.dataSource || 'Admin API Import').trim(),
      dataQuality: item.dataQuality || 'admin-imported',
      isDemo: Boolean(item.isDemo),
      lastUpdated: new Date(),
    });
  }

  if (validStops.length === 0) {
    throw Object.assign(new Error('No valid stops found in import payload.'), {
      statusCode: 400,
    });
  }

  if (isDatabaseConnected()) {
    const ops = validStops.map((doc) => ({
      updateOne: {
        filter: { stopId: doc.stopId },
        update: { $set: doc },
        upsert: true,
      },
    }));
    await Stop.bulkWrite(ops);
  } else {
    const fallback = loadLocalFallbackDataset();
    for (const s of validStops) {
      const normalized = { ...s, id: s.stopId };
      if (!fallback.stopsById.has(normalized.id)) {
        fallback.stops.push(normalized);
      }
      fallback.stopsById.set(normalized.id, normalized);
    }
  }

  return { importedCount: validStops.length, skipped };
}
