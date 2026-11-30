/**
 * Fetches verifiable Chennai MTC GTFS data from the open-data ChennaiGTFS
 * repository (MIT / ODbL-PDDL) and normalizes it into a lightweight,
 * mobile-friendly Safar city dataset in `client/public/data/cities/`.
 *
 * Usage: node scripts/import-gtfs-chennai.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.resolve(
  __dirname,
  '../client/public/data/cities/chennai.gtfs.json'
);

const BASE_URL =
  'https://raw.githubusercontent.com/ungalsoththu/ChennaiGTFS/main/data/mtc';

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvText(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const row = {};
    for (let j = 0; j < headers.length; j += 1) {
      row[headers[j]] = cols[j] ?? '';
    }
    rows.push(row);
  }
  return rows;
}

async function fetchText(fileName) {
  const res = await fetch(`${BASE_URL}/${fileName}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${fileName}: HTTP ${res.status}`);
  }
  return res.text();
}

async function main() {
  console.log('Fetching Chennai MTC GTFS metadata, stops, routes, and trips...');
  const [agencyText, feedInfoText, stopsText, routesText, tripsText] =
    await Promise.all([
      fetchText('agency.txt'),
      fetchText('feed_info.txt'),
      fetchText('stops.txt'),
      fetchText('routes.txt'),
      fetchText('trips.txt'),
    ]);

  const agencyRows = parseCsvText(agencyText);
  const feedRows = parseCsvText(feedInfoText);
  const stopRows = parseCsvText(stopsText);
  const routeRows = parseCsvText(routesText);
  const tripRows = parseCsvText(tripsText);

  const rawStopsMap = new Map();
  for (const s of stopRows) {
    const lat = Number(s.stop_lat);
    const lng = Number(s.stop_lon);
    const name = (s.stop_name || '').trim();
    if (
      !s.stop_id ||
      !name ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      continue;
    }
    rawStopsMap.set(s.stop_id, {
      id: `mtc-stop-${s.stop_id}`,
      stopId: s.stop_id,
      name,
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
    });
  }

  const routeMap = new Map(routeRows.map((r) => [r.route_id, r]));
  const selectedTripToRoute = new Map();
  const seenRouteDir = new Set();

  for (const trip of tripRows) {
    if (!routeMap.has(trip.route_id)) continue;
    const key = `${trip.route_id}::${trip.direction_id || '0'}`;
    if (seenRouteDir.has(key)) continue;
    seenRouteDir.add(key);
    selectedTripToRoute.set(trip.trip_id, {
      routeId: trip.route_id,
      directionId: trip.direction_id || '0',
    });
  }

  console.log(
    `Streaming stop_times.txt for ${selectedTripToRoute.size} canonical route trips...`
  );
  const stopTimesRes = await fetch(`${BASE_URL}/stop_times.txt`);
  if (!stopTimesRes.ok || !stopTimesRes.body) {
    throw new Error(`Failed to fetch stop_times.txt: HTTP ${stopTimesRes.status}`);
  }

  const tripStops = new Map();
  const rl = readline.createInterface({
    input: Readable.fromWeb(stopTimesRes.body),
    crlfDelay: Infinity,
  });

  let isHeader = true;
  let colIdx = {};

  for await (const line of rl) {
    if (!line.trim()) continue;
    const cols = parseCsvLine(line);
    if (isHeader) {
      isHeader = false;
      cols.forEach((h, i) => {
        colIdx[h] = i;
      });
      continue;
    }

    const tripId = cols[colIdx.trip_id];
    if (!selectedTripToRoute.has(tripId)) continue;

    const stopId = cols[colIdx.stop_id];
    const seq = Number(cols[colIdx.stop_sequence]);
    if (!rawStopsMap.has(stopId) || !Number.isFinite(seq)) continue;

    if (!tripStops.has(tripId)) tripStops.set(tripId, []);
    tripStops.get(tripId).push({
      stopId,
      seq,
      arrivalTime: cols[colIdx.arrival_time] || null,
    });
  }

  const nowIso = new Date().toISOString();
  const feedInfo = feedRows[0] || {};
  const agencyInfo = agencyRows[0] || {};
  const dataSourceLabel = `MTC Chennai GTFS (ungalsoththu/ChennaiGTFS v${feedInfo.feed_version || '0.1'})`;

  const routes = [];
  const stopRouteLinks = new Map();
  const seenShortDir = new Set();

  for (const [tripId, meta] of selectedTripToRoute.entries()) {
    const rawStops = tripStops.get(tripId);
    if (!rawStops || rawStops.length < 3) continue;

    rawStops.sort((a, b) => a.seq - b.seq);
    const gtfsRoute = routeMap.get(meta.routeId);
    const shortName = (gtfsRoute.route_short_name || gtfsRoute.route_id).trim();
    const longName = (gtfsRoute.route_long_name || '').trim();

    const dedupKey = `${shortName}::${longName}::${meta.directionId}`;
    if (seenShortDir.has(dedupKey)) continue;
    seenShortDir.add(dedupKey);

    const orderedStopIds = [];
    const seenInTrip = new Set();
    for (const item of rawStops) {
      const fullId = `mtc-stop-${item.stopId}`;
      if (seenInTrip.has(fullId)) continue;
      seenInTrip.add(fullId);
      orderedStopIds.push(fullId);
    }
    if (orderedStopIds.length < 3) continue;

    const routeId = `mtc-route-${meta.routeId}-${meta.directionId}`;
    const firstStop = rawStopsMap.get(rawStops[0].stopId);
    const lastStop = rawStopsMap.get(rawStops[rawStops.length - 1].stopId);

    orderedStopIds.forEach((fullStopId) => {
      if (!stopRouteLinks.has(fullStopId)) {
        stopRouteLinks.set(fullStopId, []);
      }
      stopRouteLinks.get(fullStopId).push(routeId);
    });

    routes.push({
      id: routeId,
      routeNumber: shortName,
      name: longName || `${firstStop.name} → ${lastStop.name}`,
      direction: `${firstStop.name} → ${lastStop.name}`,
      stopIds: orderedStopIds,
      sampleTripStart: rawStops[0].arrivalTime,
      sampleTripEnd: rawStops[rawStops.length - 1].arrivalTime,
    });
  }

  routes.sort((a, b) =>
    a.routeNumber.localeCompare(b.routeNumber, undefined, { numeric: true })
  );

  const stops = Array.from(rawStopsMap.values()).map((st) => ({
    id: st.id,
    stopId: st.stopId,
    name: st.name,
    lat: st.lat,
    lng: st.lng,
    routeIds: stopRouteLinks.get(st.id) || [],
  }));

  const payload = {
    schemaVersion: '1.0.0',
    state: {
      code: 'TN',
      name: 'Tamil Nadu',
      languages: ['en', 'ta'],
    },
    city: {
      id: 'chennai',
      name: 'Chennai',
      localNames: { ta: 'சென்னை' },
      stateCode: 'TN',
      center: [13.06, 80.22],
      defaultZoom: 12,
      isActive: true,
    },
    agency: {
      id: 'mtc-chennai',
      name: agencyInfo.agency_name || 'MTC Chennai',
      shortName: 'MTC Chennai',
      website: agencyInfo.agency_url || 'https://mtcbus.tn.gov.in',
      cityId: 'chennai',
    },
    metadata: {
      dataSource: dataSourceLabel,
      sourceUrl: 'https://github.com/ungalsoththu/ChennaiGTFS',
      dataQuality: 'gtfs-verified',
      lastUpdated: nowIso,
      stopCount: stops.length,
      routeCount: routes.length,
      isDemo: false,
    },
    stops,
    routes,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload), 'utf8');
  const sizeKb = Math.round(fs.statSync(OUT_PATH).size / 1024);
  console.log(
    `Saved ${stops.length} real MTC stops and ${routes.length} routes (${sizeKb} KB) to ${OUT_PATH}`
  );
}

main().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});
