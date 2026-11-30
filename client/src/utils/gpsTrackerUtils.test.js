import { describe, it, expect } from 'vitest';
import {
  classifyGpsAccuracy,
  detectStationaryUser,
  computeRemainingDistance,
  computeJourneyProgress,
  buildSimulationWaypoints,
} from './gpsTrackerUtils';

const SAMPLE_STOPS = [
  { id: 's1', name: 'Guindy', lat: 13.0085, lng: 80.2127 },
  { id: 's2', name: 'Airport', lat: 12.9941, lng: 80.1709 },
  { id: 's3', name: 'Chromepet', lat: 12.9516, lng: 80.1462 },
  { id: 's4', name: 'Tambaram', lat: 12.9249, lng: 80.1173 },
  { id: 's5', name: 'Kilambakkam', lat: 12.8712, lng: 80.0725 },
];
const SAMPLE_STOPS_MAP = new Map(SAMPLE_STOPS.map((s) => [s.id, s]));
const SAMPLE_ROUTE = {
  id: 'r-70v',
  routeNumber: '70V',
  stopIds: SAMPLE_STOPS.map((s) => s.id),
};

describe('gpsTrackerUtils', () => {
  it('classifies GPS accuracy properly against configurable thresholds', () => {
    expect(classifyGpsAccuracy(25, 150)).toBe('good');
    expect(classifyGpsAccuracy(100, 150)).toBe('moderate');
    expect(classifyGpsAccuracy(220, 150)).toBe('poor');
    expect(classifyGpsAccuracy(120, 100)).toBe('poor');
    expect(classifyGpsAccuracy(null, 150)).toBe('unknown');
  });

  it('detects stationary passengers vs moving buses accurately', () => {
    const baseTime = 1000000;
    const stationarySamples = [
      { lat: 13.0085, lng: 80.2127, timestamp: baseTime },
      { lat: 13.00855, lng: 80.21272, timestamp: baseTime + 15000 },
      { lat: 13.00858, lng: 80.21275, timestamp: baseTime + 35000 },
    ];
    expect(detectStationaryUser(stationarySamples)).toBe(true);

    const movingSamples = [
      { lat: 13.0085, lng: 80.2127, timestamp: baseTime },
      { lat: 13.012, lng: 80.2127, timestamp: baseTime + 35000 },
    ];
    expect(detectStationaryUser(movingSamples)).toBe(false);
  });

  it('computes route-aware distance, detects route overshoot, and falls back off-route', () => {
    const tambaram = SAMPLE_STOPS_MAP.get('s4');
    const kilambakkam = SAMPLE_STOPS_MAP.get('s5');

    const onRoute = computeRemainingDistance({
      currentCoords: { lat: 13.0086, lng: 80.2128 },
      destination: tambaram,
      route: SAMPLE_ROUTE,
      stopsById: SAMPLE_STOPS_MAP,
    });
    expect(onRoute.hasPassedRouteStop).toBe(false);
    expect(onRoute.nearestStopIndex).toBeGreaterThanOrEqual(0);
    expect(onRoute.routeAwareKm).toBeGreaterThanOrEqual(onRoute.straightLineKm);

    const overshot = computeRemainingDistance({
      currentCoords: { lat: kilambakkam.lat, lng: kilambakkam.lng },
      destination: tambaram,
      route: SAMPLE_ROUTE,
      stopsById: SAMPLE_STOPS_MAP,
    });
    expect(overshot.hasPassedRouteStop).toBe(true);

    const offRoute = computeRemainingDistance({
      currentCoords: { lat: 9.9403, lng: 78.1558 },
      destination: tambaram,
      route: SAMPLE_ROUTE,
      stopsById: SAMPLE_STOPS_MAP,
    });
    expect(offRoute.nearestStopIndex).toBe(-1);
    expect(offRoute.routeAwareKm).toBeCloseTo(offRoute.straightLineKm, 4);
  });

  it('computes bounded journey progress percentage', () => {
    expect(computeJourneyProgress(10, 10)).toBe(0);
    expect(computeJourneyProgress(10, 5)).toBe(50);
    expect(computeJourneyProgress(10, 0)).toBe(100);
    expect(computeJourneyProgress(10, 12)).toBe(0);
    expect(computeJourneyProgress(0, 0)).toBe(0);
  });

  it('builds simulation waypoints ending at destination', () => {
    const guindy = SAMPLE_STOPS_MAP.get('s1');
    const tambaram = SAMPLE_STOPS_MAP.get('s4');

    const points = buildSimulationWaypoints({
      origin: guindy,
      destination: tambaram,
      route: SAMPLE_ROUTE,
      stopsById: SAMPLE_STOPS_MAP,
      stepsPerSegment: 3,
    });

    expect(points.length).toBeGreaterThan(3);
    const last = points[points.length - 1];
    expect(last.lat).toBeCloseTo(tambaram.lat, 5);
    expect(last.lng).toBeCloseTo(tambaram.lng, 5);
  });
});
