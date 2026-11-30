import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase } from '../config/db.js';
import { State } from '../models/State.js';
import { City } from '../models/City.js';
import { Agency } from '../models/Agency.js';
import { Stop } from '../models/Stop.js';
import { Route } from '../models/Route.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHENNAI_JSON_PATH = path.resolve(
  __dirname,
  '../../../client/public/data/cities/chennai.gtfs.json'
);

async function seed() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('Cannot seed: MONGODB_URI is missing or failed to connect.');
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(CHENNAI_JSON_PATH, 'utf8'));
  const meta = raw.metadata || {};

  await State.updateOne(
    { code: 'TN' },
    { $set: { code: 'TN', name: 'Tamil Nadu', languages: ['en', 'ta'] } },
    { upsert: true }
  );

  await City.updateOne(
    { cityId: 'chennai' },
    {
      $set: {
        cityId: 'chennai',
        name: 'Chennai',
        localNames: { ta: 'சென்னை' },
        stateCode: 'TN',
        state: 'Tamil Nadu',
        center: { lat: 13.06, lng: 80.22 },
        defaultZoom: 12,
        isActive: true,
        dataSource: meta.dataSource,
        dataQuality: meta.dataQuality,
        lastUpdated: new Date(meta.lastUpdated || Date.now()),
      },
    },
    { upsert: true }
  );

  await Agency.updateOne(
    { agencyId: 'mtc-chennai' },
    {
      $set: {
        agencyId: 'mtc-chennai',
        name: raw.agency?.name || 'MTC',
        shortName: 'MTC Chennai',
        cityId: 'chennai',
        website: raw.agency?.website || 'https://mtcbus.tn.gov.in',
      },
    },
    { upsert: true }
  );

  const stopOps = (raw.stops || []).map((s) => ({
    updateOne: {
      filter: { stopId: s.id },
      update: {
        $set: {
          stopId: s.id,
          externalStopId: s.stopId,
          name: s.name,
          area: 'Chennai Metro',
          cityId: 'chennai',
          city: 'Chennai',
          stateCode: 'TN',
          state: 'Tamil Nadu',
          category: 'bus_stop',
          lat: s.lat,
          lng: s.lng,
          location: { type: 'Point', coordinates: [s.lng, s.lat] },
          routeIds: s.routeIds || [],
          dataSource: meta.dataSource,
          dataQuality: meta.dataQuality,
          isDemo: false,
          lastUpdated: new Date(meta.lastUpdated || Date.now()),
        },
      },
      upsert: true,
    },
  }));

  if (stopOps.length > 0) {
    await Stop.bulkWrite(stopOps);
  }

  const routeOps = (raw.routes || []).map((r) => ({
    updateOne: {
      filter: { routeId: r.id },
      update: {
        $set: {
          routeId: r.id,
          routeNumber: r.routeNumber,
          name: r.name,
          direction: r.direction,
          cityId: 'chennai',
          city: 'Chennai',
          agencyId: 'mtc-chennai',
          agency: 'MTC Chennai',
          stopIds: r.stopIds || [],
          stops: (r.stopIds || []).map((sid, idx) => ({
            stopId: sid,
            sequence: idx + 1,
          })),
          sampleTripStart: r.sampleTripStart || null,
          sampleTripEnd: r.sampleTripEnd || null,
          timetableAvailable: false,
          dataSource: meta.dataSource,
          dataQuality: meta.dataQuality,
          isDemo: false,
          lastUpdated: new Date(meta.lastUpdated || Date.now()),
        },
      },
      upsert: true,
    },
  }));

  if (routeOps.length > 0) {
    await Route.bulkWrite(routeOps);
  }

  console.log(
    `Seeded ${stopOps.length} stops and ${routeOps.length} routes for Chennai into MongoDB.`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
