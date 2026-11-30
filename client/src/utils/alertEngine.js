/**
 * Safar Local Alert Engine (Phase 4)
 *
 * Pure, deterministic state machine that evaluates GPS readings against
 * configurable distance thresholds with:
 * - Accuracy gating (rejects poor-accuracy readings; stricter arrival guard)
 * - Consecutive reading validation (prevents single-reading false triggers)
 * - Hysteresis & once-per-journey deduplication
 * - Passed-destination detection (via minimum distance rebound or route overshoot)
 */

export const DEFAULT_ALERT_CONFIG = {
  thresholds: [
    {
      id: 'alert-5km',
      label: '5 km Early Warning',
      distanceKm: 5.0,
      enabled: true,
      visualState: 'yellow',
      headline: 'DESTINATION APPROACHING',
      messageTemplate:
        'Your destination is approaching. You have approximately {distance} remaining.',
    },
    {
      id: 'alert-3km',
      label: '3 km Prepare Alert',
      distanceKm: 3.0,
      enabled: true,
      visualState: 'yellow',
      headline: 'PAY ATTENTION',
      messageTemplate:
        'Please pay attention. Your bus stop ({destination}) is approaching.',
    },
    {
      id: 'alert-1km',
      label: '1 km Important Alert',
      distanceKm: 1.0,
      enabled: true,
      visualState: 'orange',
      headline: 'PREPARE TO GET DOWN',
      messageTemplate:
        'Your destination is nearby ({distance} away). Please prepare to get down.',
    },
    {
      id: 'alert-500m',
      label: '500 m Urgent Alert',
      distanceKm: 0.5,
      enabled: true,
      visualState: 'red',
      headline: 'DESTINATION VERY CLOSE',
      messageTemplate:
        'Your bus stop is very close ({distance} away). Please get ready to get down.',
    },
    {
      id: 'alert-arrival',
      label: 'Arrival Alert',
      distanceKm: 0.15,
      enabled: true,
      isArrival: true,
      visualState: 'green',
      headline: 'DESTINATION REACHED',
      messageTemplate:
        'You have reached your destination ({destination}). Please get down safely.',
    },
  ],
  consecutiveReadingsRequired: 2,
  hysteresisKm: 0.12,
  arrivalMaxAccuracyMeters: 100,
  passedDetectionMinApproachKm: 1.2,
  passedDetectionReboundKm: 0.45,
};

export const HIGHWAY_ALERT_CONFIG = {
  thresholds: [
    {
      id: 'alert-15km',
      label: '15 km Early Wake-Up',
      distanceKm: 15.0,
      enabled: true,
      visualState: 'yellow',
      headline: 'HIGHWAY WAKE-UP WARNING',
      messageTemplate:
        'Wake up alert: {destination} is approximately {distance} away.',
    },
    {
      id: 'alert-10km',
      label: '10 km Highway Alert',
      distanceKm: 10.0,
      enabled: true,
      visualState: 'yellow',
      headline: 'DESTINATION IN 10 KM',
      messageTemplate:
        'Your highway destination ({destination}) is {distance} away.',
    },
    {
      id: 'alert-5km',
      label: '5 km Prepare Alert',
      distanceKm: 5.0,
      enabled: true,
      visualState: 'orange',
      headline: 'PREPARE TO GET DOWN',
      messageTemplate:
        'Only {distance} left to {destination}. Please pack your bags.',
    },
    {
      id: 'alert-2km',
      label: '2 km Urgent Alert',
      distanceKm: 2.0,
      enabled: true,
      visualState: 'red',
      headline: 'DESTINATION VERY CLOSE',
      messageTemplate:
        'Your stop ({destination}) is {distance} away. Move near the bus exit.',
    },
    {
      id: 'alert-arrival',
      label: 'Arrival Alert',
      distanceKm: 0.2,
      enabled: true,
      isArrival: true,
      visualState: 'green',
      headline: 'DESTINATION REACHED',
      messageTemplate:
        'You have reached {destination}. Please get down safely.',
    },
  ],
  consecutiveReadingsRequired: 2,
  hysteresisKm: 0.15,
  arrivalMaxAccuracyMeters: 120,
  passedDetectionMinApproachKm: 2.0,
  passedDetectionReboundKm: 0.6,
};

export function createInitialAlertEngineState() {
  return {
    initialDistanceKm: null,
    triggeredIds: [],
    pendingCounts: {},
    minDistanceKm: null,
    passedTriggered: false,
    passedPendingCount: 0,
    activeAlert: null,
    alertHistory: [],
    visualState: 'green',
  };
}

function formatAlertMessage(template, destinationName, distanceKm) {
  const distText =
    distanceKm < 1
      ? `${Math.round(distanceKm * 1000)} m`
      : `${distanceKm.toFixed(1)} km`;
  return template
    .replace('{destination}', destinationName || 'your stop')
    .replace('{distance}', distText);
}

/**
 * Determine the next upcoming enabled threshold that has not yet triggered.
 */
export function getNextAlertThreshold(config, triggeredIds = []) {
  const triggeredSet = new Set(triggeredIds);
  const enabledSorted = [...(config?.thresholds || [])]
    .filter((t) => t.enabled && !triggeredSet.has(t.id))
    .sort((a, b) => b.distanceKm - a.distanceKm);
  return enabledSorted[0] || null;
}

/**
 * Evaluate a single GPS update against the alert engine state.
 * Returns `{ nextState, newlyTriggered }` without mutating input state.
 */
export function evaluateAlertStep({
  engineState,
  config = DEFAULT_ALERT_CONFIG,
  distanceKm,
  accuracyMeters,
  accuracyThresholdMeters = 150,
  destinationName = 'Destination',
  hasPassedRouteStop = false,
  timestamp = Date.now(),
}) {
  if (
    typeof distanceKm !== 'number' ||
    !Number.isFinite(distanceKm) ||
    distanceKm < 0
  ) {
    return { nextState: engineState, newlyTriggered: [] };
  }

  // Rule 5 & 12: Reject unreliable GPS readings
  if (
    typeof accuracyMeters !== 'number' ||
    !Number.isFinite(accuracyMeters) ||
    accuracyMeters > accuracyThresholdMeters
  ) {
    return { nextState: engineState, newlyTriggered: [] };
  }

  const requiredReadings = Math.max(1, config.consecutiveReadingsRequired || 2);
  const hysteresisKm = config.hysteresisKm ?? 0.12;
  const arrivalMaxAccuracy = Math.min(
    accuracyThresholdMeters,
    config.arrivalMaxAccuracyMeters ?? 100
  );

  const triggeredSet = new Set(engineState.triggeredIds);
  const nextPending = { ...engineState.pendingCounts };
  const newlyTriggered = [];
  const initialDistanceKm =
    engineState.initialDistanceKm === null
      ? distanceKm
      : engineState.initialDistanceKm;

  // Evaluate enabled thresholds from closest (arrival) to furthest (5 km)
  // so that if a passenger crosses multiple zones at once, the most urgent alert leads.
  const orderedThresholds = [...(config.thresholds || [])]
    .filter((t) => t.enabled)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  for (const threshold of orderedThresholds) {
    if (triggeredSet.has(threshold.id)) {
      continue;
    }

    // For short trips (e.g. 4 km total), skip early-warning thresholds >= starting distance
    if (!threshold.isArrival && threshold.distanceKm >= initialDistanceKm) {
      continue;
    }

    // Rule 12: Never falsely claim arrival if accuracy isn't tight enough
    if (threshold.isArrival && accuracyMeters > arrivalMaxAccuracy) {
      nextPending[threshold.id] = 0;
      continue;
    }

    if (distanceKm <= threshold.distanceKm) {
      const count = (nextPending[threshold.id] || 0) + 1;
      if (count >= requiredReadings) {
        triggeredSet.add(threshold.id);
        nextPending[threshold.id] = 0;

        const alertRecord = {
          id: threshold.id,
          headline: threshold.headline,
          message: formatAlertMessage(
            threshold.messageTemplate,
            destinationName,
            distanceKm
          ),
          distanceKmAtTrigger: distanceKm,
          thresholdKm: threshold.distanceKm,
          visualState: threshold.visualState,
          isArrival: Boolean(threshold.isArrival),
          isPassedWarning: false,
          timestamp,
        };
        newlyTriggered.push(alertRecord);
      } else {
        nextPending[threshold.id] = count;
      }
    } else if (distanceKm > threshold.distanceKm + hysteresisKm) {
      // Outside threshold + hysteresis band -> reset pending count
      nextPending[threshold.id] = 0;
    }
  }

  // Rule 8: Passed-destination detection (only if arrival has NOT triggered)
  const arrivalAlreadyTriggered = orderedThresholds.some(
    (t) => t.isArrival && triggeredSet.has(t.id)
  );
  const nextMinDistanceKm =
    engineState.minDistanceKm === null
      ? distanceKm
      : Math.min(engineState.minDistanceKm, distanceKm);

  let nextPassedTriggered = engineState.passedTriggered;
  let nextPassedPending = engineState.passedPendingCount || 0;

  if (!nextPassedTriggered && !arrivalAlreadyTriggered) {
    const approachedCloseEnough =
      engineState.minDistanceKm !== null &&
      engineState.minDistanceKm <= (config.passedDetectionMinApproachKm ?? 1.2);
    const reboundedPastBuffer =
      approachedCloseEnough &&
      distanceKm >=
        engineState.minDistanceKm + (config.passedDetectionReboundKm ?? 0.45);

    const isWithinPassedZone =
      approachedCloseEnough ||
      distanceKm <= (config.passedDetectionMinApproachKm ?? 1.2);

    if ((hasPassedRouteStop && isWithinPassedZone) || reboundedPastBuffer) {
      nextPassedPending += 1;
      if (nextPassedPending >= requiredReadings) {
        nextPassedTriggered = true;
        nextPassedPending = 0;
        newlyTriggered.push({
          id: 'alert-passed',
          headline: 'DESTINATION MAY HAVE PASSED',
          message: `You appear to have moved past ${destinationName} (${distanceKm.toFixed(
            1
          )} km away now). Please check with the bus conductor.`,
          distanceKmAtTrigger: distanceKm,
          thresholdKm: null,
          visualState: 'red',
          isArrival: false,
          isPassedWarning: true,
          timestamp,
        });
      }
    } else {
      nextPassedPending = 0;
    }
  }

  // Pick highest-urgency newly triggered alert (first item since ordered closest-first)
  const primaryNewAlert =
    newlyTriggered.find((a) => a.isPassedWarning) || newlyTriggered[0] || null;

  const nextActiveAlert = primaryNewAlert || engineState.activeAlert;
  const nextVisualState = nextActiveAlert
    ? nextActiveAlert.visualState
    : 'green';

  const nextHistory =
    newlyTriggered.length > 0
      ? [...newlyTriggered, ...engineState.alertHistory].slice(0, 30)
      : engineState.alertHistory;

  return {
    nextState: {
      initialDistanceKm,
      triggeredIds: Array.from(triggeredSet),
      pendingCounts: nextPending,
      minDistanceKm: nextMinDistanceKm,
      passedTriggered: nextPassedTriggered,
      passedPendingCount: nextPassedPending,
      activeAlert: nextActiveAlert,
      alertHistory: nextHistory,
      visualState: nextVisualState,
    },
    newlyTriggered,
  };
}
