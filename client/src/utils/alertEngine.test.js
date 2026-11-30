import { describe, it, expect } from 'vitest';
import {
  DEFAULT_ALERT_CONFIG,
  createInitialAlertEngineState,
  evaluateAlertStep,
  getNextAlertThreshold,
} from './alertEngine';

function runSteps(steps, config = DEFAULT_ALERT_CONFIG) {
  let state = createInitialAlertEngineState();
  const allTriggered = [];

  for (const step of steps) {
    const { nextState, newlyTriggered } = evaluateAlertStep({
      engineState: state,
      config,
      destinationName: 'Koyambedu CMBT',
      accuracyThresholdMeters: 150,
      ...step,
    });
    state = nextState;
    allTriggered.push(...newlyTriggered);
  }
  return { state, allTriggered };
}

describe('alertEngine', () => {
  it('requires consecutive valid GPS readings and prevents single-reading false triggers', () => {
    const { state, allTriggered } = runSteps([
      // Single noisy dip inside 5 km, then jumps back outside hysteresis
      { distanceKm: 4.8, accuracyMeters: 20 },
      { distanceKm: 5.5, accuracyMeters: 20 },
    ]);
    expect(allTriggered).toEqual([]);
    expect(state.triggeredIds).toEqual([]);
  });

  it('triggers each threshold once per journey and prevents duplicates on jitter', () => {
    const { state, allTriggered } = runSteps([
      { distanceKm: 6.2, accuracyMeters: 20 },
      { distanceKm: 4.9, accuracyMeters: 20 },
      { distanceKm: 4.7, accuracyMeters: 20 }, // triggers 5 km
      { distanceKm: 5.05, accuracyMeters: 20 }, // jitter inside hysteresis
      { distanceKm: 4.85, accuracyMeters: 20 }, // must NOT re-trigger 5 km
      { distanceKm: 2.9, accuracyMeters: 20 },
      { distanceKm: 2.7, accuracyMeters: 20 }, // triggers 3 km
      { distanceKm: 0.9, accuracyMeters: 20 },
      { distanceKm: 0.8, accuracyMeters: 20 }, // triggers 1 km
      { distanceKm: 0.45, accuracyMeters: 20 },
      { distanceKm: 0.4, accuracyMeters: 20 }, // triggers 500 m
      { distanceKm: 0.1, accuracyMeters: 20 },
      { distanceKm: 0.08, accuracyMeters: 20 }, // triggers arrival
    ]);

    expect(allTriggered.map((a) => a.id)).toEqual([
      'alert-5km',
      'alert-3km',
      'alert-1km',
      'alert-500m',
      'alert-arrival',
    ]);
    expect(state.activeAlert?.isArrival).toBe(true);
    expect(state.visualState).toBe('green');
  });

  it('rejects poor accuracy readings and never falsely claims arrival with poor accuracy', () => {
    const { state, allTriggered } = runSteps([
      // Poor accuracy > 150 m -> ignored completely
      { distanceKm: 0.05, accuracyMeters: 280 },
      { distanceKm: 0.05, accuracyMeters: 260 },
      // Moderate accuracy (130 m <= 150 m threshold, but > 100 m arrivalMaxAccuracyMeters)
      { distanceKm: 0.05, accuracyMeters: 130 },
      { distanceKm: 0.05, accuracyMeters: 130 },
    ]);

    // 500 m / 1 km / 3 km / 5 km can trigger on 130 m moderate accuracy,
    // but arrival MUST NOT trigger when accuracy > 100 m!
    expect(allTriggered.some((a) => a.id === 'alert-arrival')).toBe(false);
    expect(state.triggeredIds).not.toContain('alert-arrival');
  });

  it('detects when a passenger has passed the destination via distance rebound or route overshoot', () => {
    const { state, allTriggered } = runSteps([
      { distanceKm: 0.8, accuracyMeters: 25 },
      { distanceKm: 0.6, accuracyMeters: 25 },
      { distanceKm: 0.4, accuracyMeters: 25 },
      // Passenger misses stop and moves further away
      { distanceKm: 0.95, accuracyMeters: 25 },
      { distanceKm: 1.15, accuracyMeters: 25 },
    ]);

    const passed = allTriggered.find((a) => a.isPassedWarning);
    expect(passed).toBeDefined();
    expect(state.passedTriggered).toBe(true);
    expect(state.visualState).toBe('red');

    // Also supports explicit route-sequence overshoot detection
    const { allTriggered: routeOvershoot } = runSteps([
      { distanceKm: 0.9, accuracyMeters: 25, hasPassedRouteStop: true },
      { distanceKm: 1.0, accuracyMeters: 25, hasPassedRouteStop: true },
    ]);
    expect(routeOvershoot.some((a) => a.isPassedWarning)).toBe(true);
  });

  it('computes next upcoming enabled threshold and resets cleanly for a new journey', () => {
    const nextBefore = getNextAlertThreshold(DEFAULT_ALERT_CONFIG, [
      'alert-5km',
    ]);
    expect(nextBefore?.id).toBe('alert-3km');

    const fresh = createInitialAlertEngineState();
    expect(fresh.triggeredIds).toEqual([]);
    expect(fresh.passedTriggered).toBe(false);
    expect(fresh.activeAlert).toBeNull();
  });
});
