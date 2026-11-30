import { describe, it, expect } from 'vitest';
import {
  isValidCoordinate,
  calculateHaversineKm,
  formatDistanceLabel,
  estimateLiveSpeedKmh,
  formatLiveEta,
  calculateCompassBearing,
  estimateWalkingMinutes,
} from './geoUtils';

describe('geoUtils', () => {
  it('validates coordinates safely and rejects invalid values', () => {
    expect(isValidCoordinate(13.0694, 80.2054)).toBe(true);
    expect(isValidCoordinate(95, 80)).toBe(false);
    expect(isValidCoordinate(13, 200)).toBe(false);
    expect(isValidCoordinate(NaN, 80)).toBe(false);
    expect(calculateHaversineKm(95, 80, 13, 80)).toBeNull();
  });

  it('computes accurate Haversine distance and formats distance labels', () => {
    // Adyar Depot (12.9978, 80.25617) to MGR Central (13.0827, 80.2755)
    const km = calculateHaversineKm(12.9978, 80.25617, 13.0827, 80.2755);
    expect(km).toBeGreaterThan(8.5);
    expect(km).toBeLessThan(11.5);
    expect(formatDistanceLabel(0.45)).toBe('450 m');
    expect(formatDistanceLabel(5.24)).toBe('5.2 km');
  });

  it('estimates live speed from hardware speed or consecutive GPS samples and formats ETA', () => {
    expect(estimateLiveSpeedKmh([], { speedMps: 10 })).toBe(36);

    const t0 = 1000000;
    const samples = [
      { lat: 13.0, lng: 80.2, timestamp: t0 },
      { lat: 13.0045, lng: 80.2, timestamp: t0 + 60000 }, // ~0.5 km in 1 min = ~30 km/h
    ];
    const speed = estimateLiveSpeedKmh(samples, null);
    expect(speed).toBeGreaterThan(25);
    expect(speed).toBeLessThan(35);

    expect(formatLiveEta(15, 30)).toBe('~30 min');
    expect(formatLiveEta(45, 30)).toBe('~1 hr 30 min');
    expect(formatLiveEta(10, null)).toBeNull();
  });

  it('computes compass direction and walking minutes between two coordinates', () => {
    expect(calculateCompassBearing(13.0, 80.2, 13.05, 80.2)).toBe('North');
    expect(calculateCompassBearing(13.0, 80.2, 13.0, 80.25)).toBe('East');
    expect(estimateWalkingMinutes(0.45)).toBe(6);
  });
});
