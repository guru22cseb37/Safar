import { isDatabaseConnected } from '../config/db.js';
import { BusSighting } from '../models/BusSighting.js';
import {
  calculateHaversineKm,
  isValidCoordinate,
} from '../utils/validators.js';

function parseOptionalCoord(raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const SIGHTING_TTL_MS = 15 * 60 * 1000;
const memorySightings = [];

function pruneExpiredMemorySightings() {
  const cutoff = Date.now() - SIGHTING_TTL_MS;
  for (let i = memorySightings.length - 1; i >= 0; i -= 1) {
    if (new Date(memorySightings[i].createdAt).getTime() < cutoff) {
      memorySightings.splice(i, 1);
    }
  }
}

export async function getSightingsHandler(req, res, next) {
  try {
    const routeNumber = (req.query.routeNumber || '').toString().trim().toUpperCase();
    const stopId = (req.query.stopId || '').toString().trim();
    const lat = parseOptionalCoord(req.query.lat);
    const lng = parseOptionalCoord(req.query.lng);
    const hasCoords = isValidCoordinate(lat, lng);

    let items = [];
    if (isDatabaseConnected()) {
      const filter = {};
      if (routeNumber) filter.routeNumber = routeNumber;
      if (stopId) filter.stopId = stopId;
      if (hasCoords) {
        filter.location = {
          $near: {
            $geometry: { type: 'Point', coordinates: [lng, lat] },
            $maxDistance: 15000,
          },
        };
      }
      items = await BusSighting.find(filter).sort({ createdAt: -1 }).limit(30).lean();
    } else {
      pruneExpiredMemorySightings();
      items = memorySightings
        .filter((s) => {
          if (routeNumber && s.routeNumber !== routeNumber) return false;
          if (stopId && s.stopId !== stopId) return false;
          if (hasCoords) {
            const d = calculateHaversineKm(lat, lng, s.lat, s.lng);
            if (d === null || d > 15) return false;
          }
          return true;
        })
        .slice(0, 30);
    }

    const now = Date.now();
    const sightings = items.map((s) => ({
      ...s,
      ageMinutes: Math.max(
        0,
        Math.round((now - new Date(s.createdAt).getTime()) / 60000)
      ),
      distanceKm: hasCoords ? calculateHaversineKm(lat, lng, s.lat, s.lng) : null,
    }));

    return res.json({
      source: isDatabaseConnected() ? 'mongodb' : 'memory-ttl',
      count: sightings.length,
      sightings,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createSightingHandler(req, res, next) {
  try {
    const routeNumber = (req.body?.routeNumber || '').toString().trim().toUpperCase();
    const stopId = (req.body?.stopId || '').toString().trim();
    const stopName = (req.body?.stopName || '').toString().trim().slice(0, 140);
    const heading = (req.body?.heading || '').toString().trim().slice(0, 140);
    const city = (req.body?.city || 'India').toString().trim().slice(0, 80);
    const crowdLevel = ['seats_free', 'standing', 'packed'].includes(
      req.body?.crowdLevel
    )
      ? req.body.crowdLevel
      : 'seats_free';
    const busType = ['ordinary', 'express', 'deluxe', 'ac'].includes(
      req.body?.busType
    )
      ? req.body.busType
      : 'ordinary';
    const lat = Number(req.body?.lat);
    const lng = Number(req.body?.lng);

    if (!routeNumber) {
      return res.status(400).json({ error: 'routeNumber is required.' });
    }
    if (!isValidCoordinate(lat, lng)) {
      return res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    }

    const doc = {
      routeNumber,
      stopId,
      stopName,
      heading,
      city,
      crowdLevel,
      busType,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      location: { type: 'Point', coordinates: [lng, lat] },
      createdAt: new Date(),
    };

    let saved;
    if (isDatabaseConnected()) {
      saved = await BusSighting.create(doc);
    } else {
      pruneExpiredMemorySightings();
      saved = { _id: `sighting-${Date.now()}`, ...doc };
      memorySightings.unshift(saved);
    }

    return res.status(201).json({
      sighting: saved,
      expiresInMinutes: 15,
    });
  } catch (err) {
    return next(err);
  }
}

async function queryNominatimPoi({ lat, lng, queries, radiusKm = 2.5, limit = 8 }) {
  const dLat = Math.max(0.012, radiusKm / 111);
  const cosLat = Math.max(0.25, Math.cos((lat * Math.PI) / 180));
  const dLng = Math.max(0.012, radiusKm / (111 * cosLat));
  const viewbox = [
    (lng - dLng).toFixed(5),
    (lat + dLat).toFixed(5),
    (lng + dLng).toFixed(5),
    (lat - dLat).toFixed(5),
  ].join(',');

  const settled = await Promise.allSettled(
    queries.map(async ({ q, tag }) => {
      const params = new URLSearchParams({
        q,
        countrycodes: 'in',
        format: 'jsonv2',
        addressdetails: '1',
        bounded: '1',
        viewbox,
        limit: String(limit),
      });
      const response = await fetch(`${NOMINATIM_SEARCH_URL}?${params.toString()}`, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'SafarTransitApp/1.0',
        },
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) return [];
      const rows = await response.json();
      return Array.isArray(rows) ? rows.map((r) => ({ ...r, _safarTag: tag })) : [];
    })
  );

  const items = [];
  const seen = new Set();
  for (const resItem of settled) {
    if (resItem.status !== 'fulfilled') continue;
    for (const row of resItem.value) {
      const pLat = Number(row.lat);
      const pLng = Number(row.lon);
      if (!isValidCoordinate(pLat, pLng)) continue;
      const distKm = calculateHaversineKm(lat, lng, pLat, pLng);
      if (distKm === null || distKm > radiusKm + 1) continue;

      const id = `poi-${row.osm_type || 'node'}-${row.osm_id || row.place_id}`;
      if (seen.has(id)) continue;
      seen.add(id);

      const name =
        (row.name || '').trim() ||
        (row.display_name || '').split(',')[0].trim() ||
        row._safarTag;
      items.push({
        id,
        name,
        kind: row._safarTag,
        area: row.address?.suburb || row.address?.road || row.address?.city || '',
        lat: Number(pLat.toFixed(6)),
        lng: Number(pLng.toFixed(6)),
        distanceKm: distKm,
      });
    }
  }

  items.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  return items.slice(0, limit);
}

export async function getNearbySafetyHandler(req, res, next) {
  try {
    const lat = parseOptionalCoord(req.query.lat);
    const lng = parseOptionalCoord(req.query.lng);
    if (!isValidCoordinate(lat, lng)) {
      return res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    }

    const places = await queryNominatimPoi({
      lat,
      lng,
      queries: [
        { q: 'police station', tag: 'police' },
        { q: 'hospital', tag: 'hospital' },
      ],
      radiusKm: 4,
      limit: 8,
    });

    return res.json({
      source: 'openstreetmap-live',
      count: places.length,
      places,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getNearbyLandmarksHandler(req, res, next) {
  try {
    const lat = parseOptionalCoord(req.query.lat);
    const lng = parseOptionalCoord(req.query.lng);
    if (!isValidCoordinate(lat, lng)) {
      return res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    }

    const landmarks = await queryNominatimPoi({
      lat,
      lng,
      queries: [
        { q: 'hospital', tag: 'Hospital' },
        { q: 'temple', tag: 'Landmark' },
        { q: 'metro station', tag: 'Metro' },
        { q: 'petrol pump', tag: 'Fuel Station' },
        { q: 'college', tag: 'College' },
      ],
      radiusKm: 0.7,
      limit: 6,
    });

    return res.json({
      source: 'openstreetmap-live',
      count: landmarks.length,
      landmarks,
    });
  } catch (err) {
    return next(err);
  }
}

const NEARBY_PLACE_CATEGORY_QUERIES = {
  hotels: [
    { q: 'hotel', tag: 'hotel' },
    { q: 'guest house', tag: 'hotel' },
    { q: 'lodge', tag: 'hotel' },
  ],
  food: [
    { q: 'restaurant', tag: 'food' },
    { q: 'cafe', tag: 'cafe' },
    { q: 'bakery', tag: 'cafe' },
    { q: 'fast food', tag: 'food' },
  ],
  hospitals: [
    { q: 'hospital', tag: 'hospital' },
    { q: 'clinic', tag: 'hospital' },
    { q: 'pharmacy', tag: 'hospital' },
  ],
  shopping: [
    { q: 'clothing store', tag: 'shopping' },
    { q: 'textiles', tag: 'shopping' },
    { q: 'shopping mall', tag: 'shopping' },
    { q: 'supermarket', tag: 'shopping' },
  ],
};

export async function getNearbyPlacesHandler(req, res, next) {
  try {
    const lat = parseOptionalCoord(req.query.lat);
    const lng = parseOptionalCoord(req.query.lng);
    if (!isValidCoordinate(lat, lng)) {
      return res.status(400).json({ error: 'Valid lat and lng coordinates are required.' });
    }

    const rawCategory = String(req.query.category || 'all').toLowerCase().trim();
    const queries =
      NEARBY_PLACE_CATEGORY_QUERIES[rawCategory] || [
        { q: 'hotel', tag: 'hotel' },
        { q: 'restaurant', tag: 'food' },
        { q: 'cafe', tag: 'cafe' },
        { q: 'hospital', tag: 'hospital' },
        { q: 'clothing store', tag: 'shopping' },
        { q: 'shopping mall', tag: 'shopping' },
      ];

    const places = await queryNominatimPoi({
      lat,
      lng,
      queries,
      radiusKm: 4,
      limit: 24,
    });

    return res.json({
      source: 'openstreetmap-live',
      category: rawCategory,
      count: places.length,
      places,
    });
  } catch (err) {
    return next(err);
  }
}
