/**
 * Reusable CLI importer to generate a Safar city dataset JSON from any
 * verified GTFS `stops.txt` CSV file.
 *
 * Usage:
 *   node scripts/import-city-csv.mjs --input stops.txt --city Madurai --state "Tamil Nadu" --code TN --source "TNSTC Madurai"
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      args[key] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : 'true';
    }
  }
  return args;
}

function splitCsvLine(line) {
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
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input || !args.city) {
    console.error(
      'Usage: node scripts/import-city-csv.mjs --input <stops.txt> --city <CityName> [--state <StateName>] [--code <StateCode>] [--source <DataSource>]'
    );
    process.exit(1);
  }

  const inputPath = path.resolve(process.cwd(), args.input);
  const cityName = args.city.trim();
  const cityId = cityName.toLowerCase().replace(/\s+/g, '-');
  const stateName = (args.state || 'India').trim();
  const stateCode = (args.code || 'IN').trim().toUpperCase();
  const dataSource = (args.source || `GTFS stops.txt (${cityName})`).trim();

  const text = fs.readFileSync(inputPath, 'utf8');
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('Input CSV must contain a header row and at least one stop.');
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idIdx = headers.indexOf('stop_id');
  const nameIdx = headers.indexOf('stop_name');
  const latIdx = headers.indexOf('stop_lat');
  const lngIdx = headers.indexOf('stop_lon');

  if (nameIdx === -1 || latIdx === -1 || lngIdx === -1) {
    throw new Error('CSV must include stop_name, stop_lat, and stop_lon columns.');
  }

  const stops = [];
  let skipped = 0;
  let latSum = 0;
  let lngSum = 0;

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const stopId = idIdx >= 0 && cols[idIdx] ? cols[idIdx] : `${cityId}-${i}`;
    const name = cols[nameIdx];
    const lat = Number(cols[latIdx]);
    const lng = Number(cols[lngIdx]);

    if (
      !name ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      skipped += 1;
      continue;
    }

    latSum += lat;
    lngSum += lng;
    stops.push({
      id: `${cityId}-stop-${stopId}`,
      stopId,
      name,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      routeIds: [],
    });
  }

  if (stops.length === 0) {
    throw new Error('No valid stops found in input CSV.');
  }

  const nowIso = new Date().toISOString();
  const payload = {
    schemaVersion: '1.0.0',
    state: { code: stateCode, name: stateName, languages: ['en'] },
    city: {
      id: cityId,
      name: cityName,
      stateCode,
      center: [
        Number((latSum / stops.length).toFixed(4)),
        Number((lngSum / stops.length).toFixed(4)),
      ],
      defaultZoom: 12,
      isActive: true,
    },
    agency: {
      id: `${cityId}-transit`,
      name: `${cityName} Public Transport`,
      shortName: cityName,
      cityId,
    },
    metadata: {
      dataSource,
      dataQuality: 'gtfs-verified',
      lastUpdated: nowIso,
      stopCount: stops.length,
      routeCount: 0,
      isDemo: false,
    },
    stops,
    routes: [],
  };

  const outPath = path.resolve(
    __dirname,
    `../client/public/data/cities/${cityId}.gtfs.json`
  );
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(payload), 'utf8');
  console.log(
    `Exported ${stops.length} stops (${skipped} skipped) to ${outPath}`
  );
}

main();
