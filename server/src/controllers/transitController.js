import { isDatabaseConnected } from '../config/db.js';
import {
  listCities,
  searchStops,
  findNearbyStops,
  findRoutes,
  loadLocalFallbackDataset,
} from '../services/transitRepository.js';
import { clampLimit } from '../utils/validators.js';

export async function getHealth(req, res) {
  const dbReady = isDatabaseConnected();
  const fallback = loadLocalFallbackDataset();
  res.json({
    status: 'ok',
    service: 'safar-api',
    database: dbReady ? 'mongodb-connected' : 'json-fallback',
    loadedStops: fallback.stops.length,
    loadedRoutes: fallback.routes.length,
    timestamp: new Date().toISOString(),
  });
}

export async function getCities(req, res, next) {
  try {
    const cities = await listCities();
    res.json({ count: cities.length, cities });
  } catch (err) {
    next(err);
  }
}

export async function getStops(req, res, next) {
  try {
    const query = req.query.q || '';
    const city = req.query.city || '';
    const limit = clampLimit(req.query.limit, 25, 100);
    const stops = await searchStops({ query, city, limit });
    res.json({ count: stops.length, stops });
  } catch (err) {
    next(err);
  }
}

export async function getNearbyStopsHandler(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusMeters = Number(req.query.radiusMeters) || 2500;
    const limit = clampLimit(req.query.limit, 25, 60);
    const allowOsmFallback = req.query.osmFallback !== 'false';

    const result = await findNearbyStops({
      lat,
      lng,
      radiusMeters,
      limit,
      allowOsmFallback,
    });
    res.json({
      source: result.source,
      count: result.stops.length,
      stops: result.stops,
    });
  } catch (err) {
    next(err);
  }
}

export async function getRoutes(req, res, next) {
  try {
    const originStopId = req.query.originStopId || '';
    const destinationStopId = req.query.destinationStopId || '';
    const routeNumber = req.query.routeNumber || '';
    const limit = clampLimit(req.query.limit, 20, 60);

    const routes = await findRoutes({
      originStopId,
      destinationStopId,
      routeNumber,
      limit,
    });
    res.json({ count: routes.length, routes });
  } catch (err) {
    next(err);
  }
}
