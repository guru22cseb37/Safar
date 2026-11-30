import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { watchUserLocation } from '../services/locationService';
import {
  estimateLiveSpeedKmh,
  formatLiveEta,
} from '../utils/geoUtils';
import {
  DEFAULT_ACCURACY_THRESHOLD_METERS,
  STALE_GPS_TIMEOUT_MS,
  classifyGpsAccuracy,
  detectStationaryUser,
  computeRemainingDistance,
  computeJourneyProgress,
  buildSimulationWaypoints,
} from '../utils/gpsTrackerUtils';
import {
  DEFAULT_ALERT_CONFIG,
  createInitialAlertEngineState,
  evaluateAlertStep,
  getNextAlertThreshold,
} from '../utils/alertEngine';

export function useJourneyTracker({
  destination,
  origin = null,
  route = null,
  stopsById = null,
  initialCoords = null,
  alertConfig = DEFAULT_ALERT_CONFIG,
  onAlertsTriggered = null,
}) {
  const [journeyStatus, setJourneyStatus] = useState('idle');
  const [trackingMode, setTrackingMode] = useState('real');
  const [batterySaver, setBatterySaver] = useState(false);
  const [accuracyThresholdMeters, setAccuracyThresholdMeters] = useState(
    DEFAULT_ACCURACY_THRESHOLD_METERS
  );

  const [currentCoords, setCurrentCoords] = useState(initialCoords);
  const [gpsErrorKey, setGpsErrorKey] = useState(null);
  const [isStale, setIsStale] = useState(false);
  const [wasBackgrounded, setWasBackgrounded] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [initialDistanceKm, setInitialDistanceKm] = useState(null);
  const [samples, setSamples] = useState([]);
  const [arrivalConfirmed, setArrivalConfirmed] = useState(false);

  const [alertEngineState, setAlertEngineState] = useState(() =>
    createInitialAlertEngineState()
  );
  const alertStateRef = useRef(alertEngineState);
  alertStateRef.current = alertEngineState;

  const [simPlaying, setSimPlaying] = useState(false);
  const [simStepIndex, setSimStepIndex] = useState(0);
  const [simAccuracyMeters, setSimAccuracyMeters] = useState(20);
  const [simSignalLost, setSimSignalLost] = useState(false);
  const [simIncludeOvershoot, setSimIncludeOvershoot] = useState(false);

  const lastUpdateRef = useRef(null);
  const wakeLockRef = useRef(null);
  const onAlertsRef = useRef(onAlertsTriggered);
  onAlertsRef.current = onAlertsTriggered;

  const simWaypoints = useMemo(
    () =>
      buildSimulationWaypoints({
        origin,
        destination,
        route,
        stopsById,
        stepsPerSegment: 4,
        includeOvershoot: simIncludeOvershoot,
      }),
    [origin, destination, route, stopsById, simIncludeOvershoot]
  );

  const recordReading = useCallback(
    (reading) => {
      setCurrentCoords(reading);
      setGpsErrorKey(null);
      setIsStale(false);
      lastUpdateRef.current = Date.now();

      setSamples((prev) => [...prev, reading].slice(-40));

      if (!destination) return;
      const stepDist = computeRemainingDistance({
        currentCoords: reading,
        destination,
        route,
        stopsById,
      });

      if (typeof stepDist.routeAwareKm === 'number') {
        const { nextState, newlyTriggered } = evaluateAlertStep({
          engineState: alertStateRef.current,
          config: alertConfig,
          distanceKm: stepDist.routeAwareKm,
          accuracyMeters: reading.accuracyMeters,
          accuracyThresholdMeters,
          destinationName: destination.name,
          hasPassedRouteStop: stepDist.hasPassedRouteStop,
          timestamp: reading.timestamp || Date.now(),
        });

        alertStateRef.current = nextState;
        setAlertEngineState(nextState);

        if (newlyTriggered.length > 0 && onAlertsRef.current) {
          onAlertsRef.current(newlyTriggered, destination.name);
        }
      }
    },
    [destination, route, stopsById, alertConfig, accuracyThresholdMeters]
  );

  // Screen Wake Lock during active real GPS tracking to keep browser tracking alive
  useEffect(() => {
    if (journeyStatus !== 'tracking' || trackingMode !== 'real') {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      setWakeLockActive(false);
      return undefined;
    }

    let cancelled = false;
    async function acquireWakeLock() {
      try {
        if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
          const sentinel = await navigator.wakeLock.request('screen');
          if (cancelled) {
            await sentinel.release();
            return;
          }
          wakeLockRef.current = sentinel;
          setWakeLockActive(true);
          sentinel.addEventListener('release', () => {
            if (!cancelled) setWakeLockActive(false);
          });
        }
      } catch {
        setWakeLockActive(false);
      }
    }
    acquireWakeLock();

    return () => {
      cancelled = true;
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      setWakeLockActive(false);
    };
  }, [journeyStatus, trackingMode]);

  useEffect(() => {
    if (journeyStatus !== 'tracking' || trackingMode !== 'real') {
      return undefined;
    }

    lastUpdateRef.current = Date.now();
    const stopWatch = watchUserLocation({
      batterySaver,
      onPosition: (reading) => {
        recordReading(reading);
      },
      onError: (err) => {
        setGpsErrorKey(err.messageKey || 'genericError');
      },
    });

    const staleTimer = window.setInterval(() => {
      if (
        lastUpdateRef.current &&
        Date.now() - lastUpdateRef.current > STALE_GPS_TIMEOUT_MS
      ) {
        setIsStale(true);
      }
    }, 5000);

    return () => {
      stopWatch();
      window.clearInterval(staleTimer);
    };
  }, [journeyStatus, trackingMode, batterySaver, recordReading]);

  useEffect(() => {
    if (journeyStatus !== 'tracking') return undefined;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setWasBackgrounded(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [journeyStatus]);

  useEffect(() => {
    if (
      journeyStatus !== 'tracking' ||
      trackingMode !== 'simulated' ||
      !simPlaying ||
      simSignalLost ||
      simWaypoints.length === 0
    ) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setSimStepIndex((prev) => {
        const next = Math.min(prev + 1, simWaypoints.length - 1);
        if (next === simWaypoints.length - 1) {
          setSimPlaying(false);
        }
        return next;
      });
    }, 1100);

    return () => window.clearInterval(timer);
  }, [
    journeyStatus,
    trackingMode,
    simPlaying,
    simSignalLost,
    simWaypoints.length,
  ]);

  useEffect(() => {
    if (
      journeyStatus !== 'tracking' ||
      trackingMode !== 'simulated' ||
      simSignalLost ||
      simWaypoints.length === 0
    ) {
      return;
    }

    const pt = simWaypoints[Math.min(simStepIndex, simWaypoints.length - 1)];
    if (pt) {
      recordReading({
        lat: pt.lat,
        lng: pt.lng,
        accuracyMeters: simAccuracyMeters,
        speedMps: null,
        timestamp: Date.now(),
        isSimulated: true,
      });
    }
  }, [
    journeyStatus,
    trackingMode,
    simStepIndex,
    simAccuracyMeters,
    simSignalLost,
    simWaypoints,
    recordReading,
  ]);

  const distanceInfo = useMemo(
    () =>
      computeRemainingDistance({
        currentCoords,
        destination,
        route,
        stopsById,
      }),
    [currentCoords, destination, route, stopsById]
  );

  useEffect(() => {
    if (
      journeyStatus === 'tracking' &&
      initialDistanceKm === null &&
      typeof distanceInfo.routeAwareKm === 'number'
    ) {
      setInitialDistanceKm(distanceInfo.routeAwareKm);
    }
  }, [journeyStatus, initialDistanceKm, distanceInfo.routeAwareKm]);

  const progressPercent = useMemo(
    () => computeJourneyProgress(initialDistanceKm, distanceInfo.routeAwareKm),
    [initialDistanceKm, distanceInfo.routeAwareKm]
  );

  const liveSpeedKmh = useMemo(
    () => estimateLiveSpeedKmh(samples, currentCoords),
    [samples, currentCoords]
  );

  const liveEtaLabel = useMemo(
    () => formatLiveEta(distanceInfo.routeAwareKm, liveSpeedKmh),
    [distanceInfo.routeAwareKm, liveSpeedKmh]
  );

  const accuracyQuality = useMemo(
    () =>
      classifyGpsAccuracy(
        currentCoords?.accuracyMeters,
        accuracyThresholdMeters
      ),
    [currentCoords?.accuracyMeters, accuracyThresholdMeters]
  );

  const isStationary = useMemo(() => detectStationaryUser(samples), [samples]);

  const gpsStatus = useMemo(() => {
    if (journeyStatus === 'idle' || journeyStatus === 'ended') return 'idle';
    if (journeyStatus === 'paused') return 'paused';
    if (trackingMode === 'simulated') {
      if (simSignalLost) return 'stale';
      if (accuracyQuality === 'poor') return 'low_accuracy';
      return 'simulated';
    }
    if (gpsErrorKey) return 'error';
    if (isStale) return 'stale';
    if (!currentCoords) return 'acquiring';
    if (accuracyQuality === 'poor') return 'low_accuracy';
    return 'active';
  }, [
    journeyStatus,
    trackingMode,
    simSignalLost,
    accuracyQuality,
    gpsErrorKey,
    isStale,
    currentCoords,
  ]);

  const nextAlertThreshold = useMemo(
    () => getNextAlertThreshold(alertConfig, alertEngineState.triggeredIds),
    [alertConfig, alertEngineState.triggeredIds]
  );

  const screenVisualState = useMemo(() => {
    if (arrivalConfirmed) return 'green';
    if (journeyStatus === 'idle' || journeyStatus === 'paused') return 'blue';
    if (journeyStatus === 'ended') return 'blue';
    return alertEngineState.visualState || 'green';
  }, [arrivalConfirmed, journeyStatus, alertEngineState.visualState]);

  const resetAlertEngine = useCallback(() => {
    const fresh = createInitialAlertEngineState();
    alertStateRef.current = fresh;
    setAlertEngineState(fresh);
    setArrivalConfirmed(false);
  }, []);

  const startJourney = useCallback(() => {
    if (!destination) return;
    setSamples([]);
    setInitialDistanceKm(null);
    setGpsErrorKey(null);
    setIsStale(false);
    setWasBackgrounded(false);
    setSimSignalLost(false);
    resetAlertEngine();
    setJourneyStatus('tracking');
  }, [destination, resetAlertEngine]);

  const pauseJourney = useCallback(() => {
    setSimPlaying(false);
    setJourneyStatus('paused');
  }, []);

  const resumeJourney = useCallback(() => {
    setIsStale(false);
    setJourneyStatus('tracking');
  }, []);

  const endJourney = useCallback(() => {
    setSimPlaying(false);
    setJourneyStatus('ended');
  }, []);

  const confirmArrival = useCallback(() => {
    setSimPlaying(false);
    setArrivalConfirmed(true);
    setJourneyStatus('ended');
  }, []);

  const resetJourney = useCallback(() => {
    setSimPlaying(false);
    setSimStepIndex(0);
    setSimSignalLost(false);
    setSamples([]);
    setInitialDistanceKm(null);
    setGpsErrorKey(null);
    setIsStale(false);
    setWasBackgrounded(false);
    resetAlertEngine();
    setJourneyStatus('idle');
    setCurrentCoords(trackingMode === 'real' ? initialCoords : null);
  }, [trackingMode, initialCoords, resetAlertEngine]);

  const switchTrackingMode = useCallback((nextMode) => {
    setSimPlaying(false);
    setSimSignalLost(false);
    setGpsErrorKey(null);
    setIsStale(false);
    setSamples([]);
    setTrackingMode(nextMode);
  }, []);

  const stepSimulatorForward = useCallback(() => {
    setSimSignalLost(false);
    setSimStepIndex((prev) => Math.min(prev + 1, simWaypoints.length - 1));
  }, [simWaypoints.length]);

  const stepSimulatorBackward = useCallback(() => {
    setSimSignalLost(false);
    setSimStepIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  return {
    journeyStatus,
    trackingMode,
    switchTrackingMode,
    batterySaver,
    setBatterySaver,
    accuracyThresholdMeters,
    setAccuracyThresholdMeters,
    currentCoords,
    gpsStatus,
    gpsErrorKey,
    accuracyQuality,
    isStationary,
    wakeLockActive,
    liveSpeedKmh,
    liveEtaLabel,
    wasBackgrounded,
    dismissBackgroundNotice: () => setWasBackgrounded(false),
    distanceInfo,
    progressPercent,
    alertEngineState,
    nextAlertThreshold,
    screenVisualState,
    arrivalConfirmed,
    startJourney,
    pauseJourney,
    resumeJourney,
    endJourney,
    confirmArrival,
    resetJourney,
    simPlaying,
    setSimPlaying,
    simStepIndex,
    setSimStepIndex,
    simWaypoints,
    simAccuracyMeters,
    setSimAccuracyMeters,
    simSignalLost,
    setSimSignalLost,
    simIncludeOvershoot,
    setSimIncludeOvershoot,
    stepSimulatorForward,
    stepSimulatorBackward,
  };
}
