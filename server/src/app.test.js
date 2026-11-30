import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

const app = createApp();

describe('Safar REST API (v1)', () => {
  it('returns health status and loaded transit dataset counts', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.loadedStops).toBeGreaterThan(1000);
    expect(res.body.loadedRoutes).toBeGreaterThan(1000);
  });

  it('lists India-wide cities with Chennai active', async () => {
    const res = await request(app).get('/api/v1/cities');
    expect(res.status).toBe(200);
    const chennai = res.body.cities.find((c) => c.cityId === 'chennai');
    expect(chennai?.isActive).toBe(true);
  });

  it('searches real Chennai stops by name', async () => {
    const res = await request(app).get('/api/v1/stops?q=Adyar&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.stops.length).toBeGreaterThan(0);
    expect(res.body.stops[0].name.toLowerCase()).toContain('adyar');
  });

  it('finds nearby stops for valid coordinates and rejects invalid coordinates', async () => {
    const okRes = await request(app).get(
      '/api/v1/stops/nearby?lat=13.0085&lng=80.2127&radiusMeters=1500&limit=5&osmFallback=false'
    );
    expect(okRes.status).toBe(200);
    expect(okRes.body.stops.length).toBeGreaterThan(0);
    expect(okRes.body.source).toBeTruthy();

    const badRes = await request(app).get(
      '/api/v1/stops/nearby?lat=999&lng=80.21'
    );
    expect(badRes.status).toBe(400);
  });

  it('validates admin stop imports and n8n status/feedback endpoints', async () => {
    const n8nStatus = await request(app).get('/api/v1/n8n/status');
    expect(n8nStatus.status).toBe(200);
    expect(n8nStatus.body.restrictions.phoneCallsAllowed).toBe(false);

    const importRes = await request(app)
      .post('/api/v1/admin/stops/import')
      .send({
        stops: [
          {
            stopId: 'test-mdu-1',
            name: 'Mattuthavani Bus Stand',
            city: 'Madurai',
            lat: 9.9403,
            lng: 78.1558,
          },
        ],
      });
    expect(importRes.status).toBe(201);
    expect(importRes.body.importedCount).toBe(1);

    const feedbackRes = await request(app)
      .post('/api/v1/n8n/feedback')
      .send({
        stopName: 'Guindy',
        city: 'Chennai',
        message: 'Stop sign updated near metro gate.',
      });
    expect(feedbackRes.status).toBe(202);
    expect(feedbackRes.body.status).toBe('accepted');
  });

  it('creates, fetches, and upvotes passenger exit tips', async () => {
    const createRes = await request(app)
      .post('/api/v1/tips')
      .send({
        stopId: 'mtc-stop-test-1',
        stopName: 'Guindy Metro',
        city: 'Chennai',
        tipText: 'Get down near metro escalator gate 2.',
      });
    expect(createRes.status).toBe(201);
    const tipId = createRes.body.tip._id;

    const listRes = await request(app).get('/api/v1/tips?stopId=mtc-stop-test-1');
    expect(listRes.status).toBe(200);
    expect(listRes.body.tips.length).toBeGreaterThan(0);

    const upvoteRes = await request(app).post(`/api/v1/tips/${tipId}/helpful`);
    expect(upvoteRes.status).toBe(200);
    expect(upvoteRes.body.tip.helpfulCount).toBe(1);
  });

  it('creates and fetches crowd-sourced live bus sightings and validates safety/landmark queries', async () => {
    const createSighting = await request(app)
      .post('/api/v1/sightings')
      .send({
        routeNumber: '21G',
        stopName: 'Guindy',
        heading: 'Broadway',
        city: 'Chennai',
        crowdLevel: 'seats_free',
        busType: 'ordinary',
        lat: 13.0085,
        lng: 80.2127,
      });
    expect(createSighting.status).toBe(201);
    expect(createSighting.body.sighting.routeNumber).toBe('21G');

    const listSightings = await request(app).get(
      '/api/v1/sightings?routeNumber=21G&lat=13.0085&lng=80.2127'
    );
    expect(listSightings.status).toBe(200);
    expect(listSightings.body.sightings.length).toBeGreaterThan(0);

    const badSafety = await request(app).get('/api/v1/safety/nearby?lat=999&lng=80');
    expect(badSafety.status).toBe(400);

    const badLandmark = await request(app).get('/api/v1/landmarks/nearby?lat=bad&lng=80');
    expect(badLandmark.status).toBe(400);
  });
});
