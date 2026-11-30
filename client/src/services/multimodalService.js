import { calculateHaversineKm, isValidCoordinate } from '../utils/geoUtils';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';

export const MAJOR_INDIA_HUBS = [
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, transitLabel: 'MTC + CMRL Metro + MRTS' },
  { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946, transitLabel: 'BMTC + Namma Metro' },
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867, transitLabel: 'TGSRTC + Hyderabad Metro + MMTS' },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777, transitLabel: 'BEST + Mumbai Metro + Local Rail' },
  { id: 'delhi', name: 'Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209, transitLabel: 'DTC + Delhi Metro' },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673, transitLabel: 'KSRTC + Kochi Metro + Water Metro' },
  { id: 'madurai', name: 'Madurai', state: 'Tamil Nadu', lat: 9.9252, lng: 78.1198, transitLabel: 'TNSTC Madurai + Junction Rail' },
  { id: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558, transitLabel: 'TNSTC Coimbatore + Junction Rail' },
];

/**
 * Fetch real Metro & Railway stations around any coordinate or Indian city hub
 * using OpenStreetMap Nominatim so passengers can plan multimodal Bus + Metro + Rail transfers.
 */
export async function fetchMultimodalHubsNear({
  lat,
  lng,
  radiusKm = 8,
  limit = 16,
  signal,
}) {
  if (!isValidCoordinate(lat, lng)) return [];

  const dLat = Math.max(0.03, radiusKm / 111);
  const cosLat = Math.max(0.25, Math.cos((lat * Math.PI) / 180));
  const dLng = Math.max(0.03, radiusKm / (111 * cosLat));
  const viewbox = [
    (lng - dLng).toFixed(5),
    (lat + dLat).toFixed(5),
    (lng + dLng).toFixed(5),
    (lat - dLat).toFixed(5),
  ].join(',');

  const queries = [
    { q: 'metro station', mode: 'metro' },
    { q: 'railway station', mode: 'railway' },
  ];

  const settled = await Promise.allSettled(
    queries.map(async ({ q, mode }) => {
      const params = new URLSearchParams({
        q,
        countrycodes: 'in',
        format: 'jsonv2',
        addressdetails: '1',
        bounded: '1',
        viewbox,
        limit: '12',
      });
      const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
        headers: { Accept: 'application/json' },
        signal,
      });
      if (!response.ok) return [];
      const raw = await response.json();
      return Array.isArray(raw) ? raw.map((item) => ({ ...item, _mode: mode })) : [];
    })
  );

  const hubs = [];
  const seen = new Set();

  for (const resItem of settled) {
    if (resItem.status !== 'fulfilled') continue;
    for (const row of resItem.value) {
      const sLat = Number(row.lat);
      const sLng = Number(row.lon);
      if (!isValidCoordinate(sLat, sLng)) continue;

      const distKm = calculateHaversineKm(lat, lng, sLat, sLng);
      if (distKm === null || distKm > radiusKm + 2) continue;

      const id = `mm-${row.osm_type || 'node'}-${row.osm_id || row.place_id}`;
      if (seen.has(id)) continue;
      seen.add(id);

      const addr = row.address || {};
      const name =
        (row.name || '').trim() ||
        (row.display_name || '').split(',')[0].trim() ||
        'Transit Hub';

      hubs.push({
        id,
        stopId: id,
        name,
        area: addr.suburb || addr.neighbourhood || addr.city || 'Transit Interchange',
        city: addr.city || addr.town || addr.state_district || 'India',
        state: addr.state || 'India',
        category: 'railway',
        transitMode: row._mode,
        lat: Number(sLat.toFixed(6)),
        lng: Number(sLng.toFixed(6)),
        routeIds: [],
        distanceKm: distKm,
        dataSource: row._mode === 'metro' ? 'OpenStreetMap Metro' : 'OpenStreetMap Rail',
        dataQuality: 'osm-live',
        isDemo: false,
      });
    }
  }

  hubs.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
  return hubs.slice(0, limit);
}
