import { describe, it, expect } from 'vitest';
import {
  INDIA_CITIES,
  hydrateCityDataset,
  parseGtfsStopsCsv,
  getPopularTransitHubs,
  searchTransitStops,
  findTransitRoutes,
  findTransferRoutes,
  calculateTransitRouteDistanceKm,
  getNearbyStops,
} from './transitDataService';

describe('transitDataService', () => {
  it('defines India-wide city registry with Chennai active', () => {
    const chennai = INDIA_CITIES.find((c) => c.id === 'chennai');
    expect(chennai?.status).toBe('active');
    expect(INDIA_CITIES.length).toBeGreaterThanOrEqual(10);
  });

  it('hydrates compact GTFS city payloads cleanly with shared metadata', () => {
    const hydrated = hydrateCityDataset({
      city: { name: 'Chennai' },
      state: { name: 'Tamil Nadu' },
      agency: { shortName: 'MTC Chennai' },
      metadata: {
        dataSource: 'MTC Chennai GTFS',
        dataQuality: 'gtfs-verified',
        lastUpdated: '2026-11-30T00:00:00Z',
        isDemo: false,
      },
      stops: [
        { id: 's1', stopId: '1', name: 'Adyar Depot', lat: 12.9978, lng: 80.25617, routeIds: ['r1'] },
        { id: 's2', stopId: '2', name: 'Guindy', lat: 13.0085, lng: 80.2127, routeIds: ['r1'] },
        { id: 'bad', name: 'Invalid', lat: 999, lng: 80 },
      ],
      routes: [
        { id: 'r1', routeNumber: '5E', name: 'Guindy - Adyar', stopIds: ['s2', 's1'] },
      ],
    });

    expect(hydrated.stops).toHaveLength(2);
    expect(hydrated.stops[0].isDemo).toBe(false);
    expect(hydrated.stops[0].dataSource).toBe('MTC Chennai GTFS');
    expect(hydrated.routes).toHaveLength(1);
  });

  it('parses valid GTFS stops.txt CSV and skips invalid rows', () => {
    const csv = [
      'stop_id,stop_name,stop_lat,stop_lon',
      'MDU1,Mattuthavani,9.9403,78.1558',
      'MDU2,Bad Coord,199.0,78.1',
      'MDU3,Periyar,9.9149,78.1112',
    ].join('\n');

    const result = parseGtfsStopsCsv(csv, {
      city: 'Madurai',
      state: 'Tamil Nadu',
    });

    expect(result.stops).toHaveLength(2);
    expect(result.skipped).toBe(1);
    expect(result.stops[0].city).toBe('Madurai');
    expect(result.stops[0].isDemo).toBe(false);
  });

  it('ranks busiest transit hubs, searches stops, and computes route distance', () => {
    const stops = [
      { id: 'gtfs-1', name: 'Guindy', area: 'Chennai', city: 'Chennai', category: 'bus_stop', lat: 13.0086, lng: 80.2128, routeIds: ['r1', 'r2'], isDemo: false },
      { id: 'gtfs-2', name: 'Adyar Depot', area: 'Chennai', city: 'Chennai', category: 'bus_stop', lat: 12.9978, lng: 80.2562, routeIds: ['r1'], isDemo: false },
    ];
    const routes = [
      { id: 'r1', routeNumber: '5E', stopIds: ['gtfs-1', 'gtfs-2'] },
    ];
    const stopsById = new Map(stops.map((s) => [s.id, s]));

    const hubs = getPopularTransitHubs(stops, 1);
    expect(hubs[0].id).toBe('gtfs-1');

    const searchRes = searchTransitStops(stops, 'Guindy');
    expect(searchRes[0].id).toBe('gtfs-1');

    const matchedRoutes = findTransitRoutes(routes, 'gtfs-1', 'gtfs-2');
    expect(matchedRoutes).toHaveLength(1);

    const distKm = calculateTransitRouteDistanceKm(
      matchedRoutes[0],
      stopsById,
      'gtfs-1',
      'gtfs-2'
    );
    expect(distKm).toBeGreaterThan(3);
    expect(distKm).toBeLessThan(8);

    const nearby = getNearbyStops(stops, 12.998, 80.256, 1);
    expect(nearby[0].id).toBe('gtfs-2');
  });

  it('finds 1-transfer bus routes when no single direct route connects stops', () => {
    const stops = [
      { id: 'A', name: 'Origin Stop', lat: 13.0, lng: 80.2 },
      { id: 'M', name: 'Guindy Hub', lat: 13.01, lng: 80.21 },
      { id: 'B', name: 'Final Stop', lat: 12.95, lng: 80.15 },
    ];
    const stopsById = new Map(stops.map((s) => [s.id, s]));
    const routes = [
      { id: 'r1', routeNumber: '27B', stopIds: ['A', 'M'] },
      { id: 'r2', routeNumber: '21G', stopIds: ['M', 'B'] },
    ];

    expect(findTransitRoutes(routes, 'A', 'B')).toEqual([]);
    const transfers = findTransferRoutes(routes, stopsById, 'A', 'B', 3);
    expect(transfers).toHaveLength(1);
    expect(transfers[0].firstRoute.routeNumber).toBe('27B');
    expect(transfers[0].transferStop.id).toBe('M');
    expect(transfers[0].secondRoute.routeNumber).toBe('21G');
  });
});
