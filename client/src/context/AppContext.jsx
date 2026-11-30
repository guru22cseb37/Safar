import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import { TRANSLATIONS } from '../data/translations';
import {
  DEFAULT_ALERT_CONFIG,
  HIGHWAY_ALERT_CONFIG,
} from '../utils/alertEngine';
import {
  fetchCityDataset,
  getStoredAdminImports,
  saveAdminImportStops,
  clearAdminImportStops,
  getNearbyStops,
} from '../services/transitDataService';
import {
  checkBackendHealth,
  fetchNearbyStopsApi,
} from '../services/apiClient';
import { fetchNearbyBusStopsDirectOsm } from '../services/nominatimService';
import { calculateHaversineKm } from '../utils/geoUtils';
import {
  dispatchAlertOutputs,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
} from '../services/alertOutputService';
import {
  DEFAULT_ACCESSIBILITY,
  getStoredLanguage,
  saveStoredLanguage,
  getStoredTravelMode,
  saveStoredTravelMode,
  getOnboardingCompleted,
  setOnboardingCompleted,
  getStoredAccessibility,
  saveStoredAccessibility,
  getRecentDestinations,
  addRecentDestination,
  clearRecentDestinations,
  getSavedPlaces,
  upsertSavedPlace,
  removeSavedPlace,
  clearAllSavedPlaces,
  getStoredAlertConfig,
  saveStoredAlertConfig,
  getStoredAlertHistory,
  appendStoredAlertHistory,
  clearStoredAlertHistory,
  getStoredNotificationChannels,
  saveStoredNotificationChannels,
} from '../services/storageService';
import { checkCurrentLocation } from '../services/locationService';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [language, setLanguageState] = useState(() => getStoredLanguage());
  const [travelMode, setTravelModeState] = useState(() => getStoredTravelMode());
  const [onboardingOpen, setOnboardingOpen] = useState(
    () => !getOnboardingCompleted()
  );
  const [accessibility, setAccessibilityState] = useState(() =>
    getStoredAccessibility()
  );
  const [selectedOrigin, setSelectedOrigin] = useState(null);
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [recentDestinations, setRecentDestinations] = useState(() =>
    getRecentDestinations()
  );
  const [savedPlaces, setSavedPlaces] = useState(() => getSavedPlaces());
  const [alertConfig, setAlertConfigState] = useState(() =>
    getStoredAlertConfig()
  );
  const [alertHistoryLog, setAlertHistoryLog] = useState(() =>
    getStoredAlertHistory()
  );
  const [notificationChannels, setNotificationChannelsState] = useState(() =>
    getStoredNotificationChannels()
  );
  const [notificationPermission, setNotificationPermission] = useState(() =>
    getBrowserNotificationPermission()
  );
  const [locationState, setLocationState] = useState({
    status: 'idle',
    coords: null,
    errorKey: null,
  });

  const [cityDatasetState, setCityDatasetState] = useState({
    status: 'loading',
    metadata: null,
    stops: [],
    routes: [],
    error: null,
  });
  const [backendStatus, setBackendStatus] = useState({
    reachable: false,
    data: null,
  });
  const [adminImportedStops, setAdminImportedStops] = useState(() =>
    getStoredAdminImports()
  );
  const [nearbyStopsState, setNearbyStopsState] = useState({
    status: 'idle', // 'idle' | 'loading' | 'ready' | 'error'
    stops: [],
    source: null,
    refCoords: null,
  });

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.largeText = accessibility.largeText ? 'true' : 'false';
    root.dataset.highContrast = accessibility.highContrast ? 'true' : 'false';
    root.dataset.reducedMotion = accessibility.reducedMotion ? 'true' : 'false';
  }, [accessibility]);

  useEffect(() => {
    let active = true;

    fetchCityDataset('chennai')
      .then((dataset) => {
        if (!active || !dataset) return;
        setCityDatasetState({
          status: 'ready',
          metadata: dataset.metadata,
          stops: dataset.stops,
          routes: dataset.routes,
          error: null,
        });
      })
      .catch((err) => {
        if (!active) return;
        setCityDatasetState({
          status: 'error',
          metadata: null,
          stops: [],
          routes: [],
          error: err.message,
        });
      });

    checkBackendHealth().then((status) => {
      if (active) setBackendStatus(status);
    });

    return () => {
      active = false;
    };
  }, []);

  // 100% real GTFS stops + real admin-imported stops + discovered Pan-India nearby stops
  const allStops = useMemo(() => {
    const map = new Map();
    for (const s of cityDatasetState.stops) map.set(s.id, s);
    for (const s of adminImportedStops) map.set(s.id, s);
    for (const s of nearbyStopsState.stops) {
      if (!map.has(s.id)) map.set(s.id, s);
    }
    return Array.from(map.values());
  }, [cityDatasetState.stops, adminImportedStops, nearbyStopsState.stops]);

  const allRoutes = useMemo(() => {
    return [...cityDatasetState.routes];
  }, [cityDatasetState.routes]);

  const stopsById = useMemo(() => {
    const map = new Map();
    for (const st of allStops) {
      map.set(st.id, st);
    }
    return map;
  }, [allStops]);

  const importAdminStops = useCallback((newStops) => {
    setAdminImportedStops(saveAdminImportStops(newStops));
  }, []);

  const clearAdminStops = useCallback(() => {
    setAdminImportedStops(clearAdminImportStops());
  }, []);

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const setLanguage = useCallback((nextLang) => {
    const valid = ['en', 'ta', 'hi', 'te', 'ml', 'kn'];
    const normalized = valid.includes(nextLang) ? nextLang : 'en';
    setLanguageState(normalized);
    saveStoredLanguage(normalized);
  }, []);

  const switchTravelMode = useCallback((mode) => {
    const normalized = mode === 'highway' ? 'highway' : 'city';
    setTravelModeState(normalized);
    saveStoredTravelMode(normalized);
    const preset =
      normalized === 'highway' ? HIGHWAY_ALERT_CONFIG : DEFAULT_ALERT_CONFIG;
    saveStoredAlertConfig(preset);
    setAlertConfigState(preset);
  }, []);

  const completeOnboarding = useCallback(() => {
    setOnboardingCompleted(true);
    setOnboardingOpen(false);
  }, []);

  const openOnboarding = useCallback(() => {
    setOnboardingOpen(true);
  }, []);

  const updateAccessibility = useCallback((updater) => {
    setAccessibilityState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveStoredAccessibility(next);
      return next;
    });
  }, []);

  const selectOrigin = useCallback((origin) => {
    setSelectedOrigin(origin);
  }, []);

  const clearOrigin = useCallback(() => {
    setSelectedOrigin(null);
  }, []);

  const selectDestination = useCallback((stop) => {
    setSelectedDestination(stop);
    if (stop && !stop.isCustomPin) {
      const nextRecent = addRecentDestination(stop);
      setRecentDestinations(nextRecent);
    }
    setSelectedRoute((prevRoute) => {
      if (!prevRoute || !stop) return null;
      return prevRoute.stopIds?.includes(stop.id) ? prevRoute : null;
    });
  }, []);

  const clearDestination = useCallback(() => {
    setSelectedDestination(null);
    setSelectedRoute(null);
  }, []);

  const selectRoute = useCallback((route) => {
    setSelectedRoute(route);
  }, []);

  const clearRoute = useCallback(() => {
    setSelectedRoute(null);
  }, []);

  const swapOriginAndDestination = useCallback(() => {
    if (!selectedDestination || !selectedOrigin || selectedOrigin.isGps) {
      return false;
    }
    const prevOrigin = selectedOrigin;
    const prevDest = selectedDestination;
    setSelectedOrigin(prevDest);
    setSelectedDestination(prevOrigin);
    setSelectedRoute(null);
    return true;
  }, [selectedDestination, selectedOrigin]);

  const clearRecents = useCallback(() => {
    setRecentDestinations(clearRecentDestinations());
  }, []);

  const savePlace = useCallback((stop, label) => {
    setSavedPlaces(upsertSavedPlace(stop, label));
  }, []);

  const deleteSavedPlace = useCallback((stopId) => {
    setSavedPlaces(removeSavedPlace(stopId));
  }, []);

  const updateAlertConfig = useCallback((updater) => {
    setAlertConfigState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveStoredAlertConfig(next);
      return next;
    });
  }, []);

  const resetAlertConfig = useCallback(() => {
    const preset =
      travelMode === 'highway' ? HIGHWAY_ALERT_CONFIG : DEFAULT_ALERT_CONFIG;
    saveStoredAlertConfig(preset);
    setAlertConfigState(preset);
  }, [travelMode]);

  const updateNotificationChannels = useCallback((updater) => {
    setNotificationChannelsState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveStoredNotificationChannels(next);
      return next;
    });
  }, []);

  const askNotificationPermission = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setNotificationPermission(result);
    return result;
  }, []);

  const recordAlertEvents = useCallback(
    (events, destinationName) => {
      if (!Array.isArray(events) || events.length === 0) return;

      const enriched = events.map((ev) => ({
        ...ev,
        destinationName: destinationName || 'Destination',
        entryId: `${ev.id}-${ev.timestamp}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
      }));
      setAlertHistoryLog(appendStoredAlertHistory(enriched));

      const primaryAlert =
        events.find((e) => e.isPassedWarning) || events[0];
      dispatchAlertOutputs({
        alert: primaryAlert,
        destinationName,
        language,
        channels: notificationChannels,
      });
    },
    [language, notificationChannels]
  );

  const clearAlertHistory = useCallback(() => {
    setAlertHistoryLog(clearStoredAlertHistory());
  }, []);

  const deleteAllLocalUserData = useCallback(() => {
    setRecentDestinations(clearRecentDestinations());
    setSavedPlaces(clearAllSavedPlaces());
    setAlertHistoryLog(clearStoredAlertHistory());
    setAdminImportedStops(clearAdminImportStops());
    setSelectedOrigin(null);
    setSelectedDestination(null);
    setSelectedRoute(null);
    setAccessibilityState(DEFAULT_ACCESSIBILITY);
    saveStoredAccessibility(DEFAULT_ACCESSIBILITY);
  }, []);

  const loadNearbyBusStopsAt = useCallback(
    async (lat, lng, radiusMeters = 2500) => {
      setNearbyStopsState((prev) => ({
        ...prev,
        status: 'loading',
        refCoords: { lat, lng },
      }));

      try {
        const apiRes = await fetchNearbyStopsApi({
          lat,
          lng,
          radiusMeters,
          limit: 25,
        });
        const stops = Array.isArray(apiRes?.stops) ? apiRes.stops : [];
        if (stops.length > 0) {
          setNearbyStopsState({
            status: 'ready',
            stops,
            source: apiRes.source || 'api',
            refCoords: { lat, lng },
          });
          return stops;
        }
      } catch {
        // Fallback to local GTFS + direct OpenStreetMap Overpass
      }

      // Check local loaded stops within radius
      const localMatches = getNearbyStops(
        [...cityDatasetState.stops, ...adminImportedStops],
        lat,
        lng,
        25
      )
        .map((s) => ({
          ...s,
          distanceKm: calculateHaversineKm(lat, lng, s.lat, s.lng),
        }))
        .filter((s) => s.distanceKm !== null && s.distanceKm <= radiusMeters / 1000);

      if (localMatches.length >= 3) {
        setNearbyStopsState({
          status: 'ready',
          stops: localMatches,
          source: 'gtfs-local',
          refCoords: { lat, lng },
        });
        return localMatches;
      }

      try {
        const osmStops = await fetchNearbyBusStopsDirectOsm({
          lat,
          lng,
          radiusMeters,
          limit: 25,
        });
        const merged = [...localMatches, ...osmStops].slice(0, 25);
        setNearbyStopsState({
          status: 'ready',
          stops: merged,
          source: localMatches.length > 0 ? 'hybrid' : 'openstreetmap-live',
          refCoords: { lat, lng },
        });
        return merged;
      } catch {
        setNearbyStopsState({
          status: localMatches.length > 0 ? 'ready' : 'error',
          stops: localMatches,
          source: localMatches.length > 0 ? 'gtfs-local' : null,
          refCoords: { lat, lng },
        });
        return localMatches;
      }
    },
    [cityDatasetState.stops, adminImportedStops]
  );

  const requestLocationCheck = useCallback(async () => {
    setLocationState((prev) => ({
      ...prev,
      status: 'loading',
      errorKey: null,
    }));

    const result = await checkCurrentLocation();
    if (result.status === 'success') {
      const coords = {
        lat: result.lat,
        lng: result.lng,
        accuracyMeters: result.accuracyMeters,
        timestamp: result.timestamp,
      };
      setLocationState({
        status: 'success',
        coords,
        errorKey: null,
      });
      setSelectedOrigin({
        id: 'gps-current',
        name: 'Current GPS Location',
        area: `±${result.accuracyMeters} m accuracy`,
        city: 'GPS',
        lat: result.lat,
        lng: result.lng,
        isGps: true,
      });
      loadNearbyBusStopsAt(result.lat, result.lng);
    } else {
      setLocationState({
        status: 'error',
        coords: null,
        errorKey: result.messageKey,
      });
    }
    return result;
  }, [loadNearbyBusStopsAt]);

  return (
    <AppContext.Provider
      value={{
        language,
        setLanguage,
        travelMode,
        switchTravelMode,
        t,
        onboardingOpen,
        completeOnboarding,
        openOnboarding,
        accessibility,
        updateAccessibility,
        cityDatasetState,
        backendStatus,
        allStops,
        allRoutes,
        stopsById,
        adminImportedStops,
        importAdminStops,
        clearAdminStops,
        selectedOrigin,
        selectOrigin,
        clearOrigin,
        selectedDestination,
        selectDestination,
        clearDestination,
        selectedRoute,
        selectRoute,
        clearRoute,
        swapOriginAndDestination,
        recentDestinations,
        clearRecents,
        savedPlaces,
        savePlace,
        deleteSavedPlace,
        alertConfig,
        updateAlertConfig,
        resetAlertConfig,
        alertHistoryLog,
        recordAlertEvents,
        clearAlertHistory,
        notificationChannels,
        updateNotificationChannels,
        notificationPermission,
        askNotificationPermission,
        deleteAllLocalUserData,
        locationState,
        requestLocationCheck,
        nearbyStopsState,
        loadNearbyBusStopsAt,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
