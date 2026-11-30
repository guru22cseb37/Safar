import { isValidCoordinate, calculateHaversineKm } from '../utils/geoUtils';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_ENDPOINTS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

function mapOsmTypeToCategory(item) {
  const cls = (item.class || '').toLowerCase();
  const type = (item.type || '').toLowerCase();

  if (type === 'bus_stop' || type === 'bus_station') return 'bus_stop';
  if (cls === 'railway' || type === 'station' || type === 'halt') return 'railway';
  if (cls === 'aeroway' || type === 'aerodrome') return 'airport';
  if (type === 'hospital' || type === 'clinic') return 'hospital';
  if (type === 'college' || type === 'university' || type === 'school') return 'college';
  if (type === 'city' || type === 'town' || type === 'village') return 'city';
  if (cls === 'place') return 'area';
  return 'landmark';
}

export function normalizeNominatimResult(item) {
  const lat = Number(item?.lat);
  const lng = Number(item?.lon);
  if (!item || !isValidCoordinate(lat, lng)) return null;

  const addr = item.address || {};
  const primaryName =
    item.name ||
    addr.amenity ||
    addr.road ||
    addr.suburb ||
    addr.city ||
    addr.town ||
    item.display_name?.split(',')[0] ||
    'Place in India';

  const city =
    addr.city ||
    addr.town ||
    addr.state_district ||
    addr.county ||
    addr.state ||
    'India';

  const area =
    addr.suburb || addr.neighbourhood || addr.village || addr.road || city;

  return {
    id: `osm-${item.osm_type || 'node'}-${item.osm_id || item.place_id}`,
    stopId: String(item.place_id || item.osm_id),
    name: primaryName.trim(),
    displayName: item.display_name,
    area,
    city,
    state: addr.state || 'India',
    category: mapOsmTypeToCategory(item),
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    routeIds: [],
    dataSource: 'OpenStreetMap Nominatim',
    dataQuality: 'osm-live',
    isDemo: false,
  };
}

/**
 * Search real places, railway stations, airports, hospitals, colleges, and cities
 * across India via OpenStreetMap Nominatim.
 */
export async function searchIndiaPlacesOnline(query, { limit = 8, signal } = {}) {
  const q = (query || '').trim();
  if (q.length < 3) return [];

  const params = new URLSearchParams({
    q,
    countrycodes: 'in',
    format: 'jsonv2',
    addressdetails: '1',
    limit: String(limit),
  });

  const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`OpenStreetMap search failed (HTTP ${response.status})`);
  }

  const raw = await response.json();
  if (!Array.isArray(raw)) return [];

  return raw.map(normalizeNominatimResult).filter(Boolean);
}

async function fetchNominatimNearbyDirect({ lat, lng, safeRadius, signal }) {
  const dLat = Math.max(0.015, safeRadius / 111000);
  const cosLat = Math.max(0.25, Math.cos((lat * Math.PI) / 180));
  const dLng = Math.max(0.015, safeRadius / (111000 * cosLat));
  const viewbox = [
    (lng - dLng).toFixed(5),
    (lat + dLat).toFixed(5),
    (lng + dLng).toFixed(5),
    (lat - dLat).toFixed(5),
  ].join(',');

  const params = new URLSearchParams({
    q: 'bus stop',
    countrycodes: 'in',
    format: 'jsonv2',
    addressdetails: '1',
    bounded: '1',
    viewbox,
    limit: '25',
  });

  const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) return [];

  const raw = await response.json();
  if (!Array.isArray(raw)) return [];

  const maxKm = safeRadius / 1000 + 0.5;
  return raw
    .map((item) => {
      const normalized = normalizeNominatimResult(item);
      if (!normalized) return null;
      const distKm = calculateHaversineKm(lat, lng, normalized.lat, normalized.lng);
      if (distKm > maxKm) return null;
      return {
        ...normalized,
        category: 'bus_stop',
        distanceKm: distKm,
        dataSource: 'OpenStreetMap Live',
      };
    })
    .filter(Boolean);
}

/**
 * Direct client-side OpenStreetMap query (Overpass + Nominatim viewbox fallback)
 * for real bus stops around any coordinate in India.
 */
export async function fetchNearbyBusStopsDirectOsm({
  lat,
  lng,
  radiusMeters = 2500,
  limit = 20,
  signal,
}) {
  if (!isValidCoordinate(lat, lng)) return [];
  const safeRadius = Math.min(Math.max(Number(radiusMeters) || 2500, 300), 5000);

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
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
        signal: signal || AbortSignal.timeout(4500),
      });
      if (!response.ok) {
        throw new Error(`Overpass nearby search failed (HTTP ${response.status})`);
      }
      return response.json();
    })
  );

  const [overpassRes, nominatimRes] = await Promise.allSettled([
    overpassPromise,
    fetchNominatimNearbyDirect({ lat, lng, safeRadius, signal }),
  ]);

  const seen = new Set();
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
      if (seen.has(id)) continue;
      seen.add(id);

      const tags = el.tags || {};
      const name =
        (tags.name || tags['name:en'] || tags.operator || '').trim() ||
        (tags.amenity === 'bus_station' ? 'Bus Station' : 'Bus Stop');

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
        distanceKm: calculateHaversineKm(lat, lng, sLat, sLng),
        dataSource: 'OpenStreetMap Live',
        dataQuality: 'osm-live',
        isDemo: false,
      });
    }
  }

  if (nominatimRes.status === 'fulfilled' && Array.isArray(nominatimRes.value)) {
    for (const nStop of nominatimRes.value) {
      if (seen.has(nStop.id)) continue;
      const nearDuplicate = stops.some(
        (existing) =>
          calculateHaversineKm(existing.lat, existing.lng, nStop.lat, nStop.lng) < 0.04
      );
      if (nearDuplicate) continue;
      seen.add(nStop.id);
      stops.push(nStop);
    }
  }

  stops.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  return stops.slice(0, limit);
}
