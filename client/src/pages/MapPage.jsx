import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LocateFixed,
  MapPin,
  Navigation,
  Bus,
  AlertCircle,
  Search,
  X,
  Bookmark,
  Compass,
  TrainFront,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import TransitMap from '../components/map/TransitMap';
import {
  calculateHaversineKm,
  calculateCompassBearing,
  estimateWalkingMinutes,
  formatDistanceLabel,
} from '../utils/geoUtils';
import {
  getNearbyStops,
  getTransitUpcomingStops,
  calculateTransitRouteDistanceKm,
} from '../services/transitDataService';
import {
  MAJOR_INDIA_HUBS,
  fetchMultimodalHubsNear,
} from '../services/multimodalService';
import './MapPage.css';

export default function MapPage() {
  const {
    t,
    cityDatasetState,
    allStops,
    stopsById,
    selectedOrigin,
    selectedDestination,
    selectDestination,
    clearDestination,
    selectedRoute,
    clearRoute,
    savedPlaces,
    savePlace,
    deleteSavedPlace,
    locationState,
    requestLocationCheck,
    nearbyStopsState,
    loadNearbyBusStopsAt,
  } = useApp();

  const [multimodalHubs, setMultimodalHubs] = useState([]);
  const [multimodalLoading, setMultimodalLoading] = useState(false);
  const [activeCityHubId, setActiveCityHubId] = useState(null);

  const loadMultimodalAround = async (lat, lng) => {
    setMultimodalLoading(true);
    try {
      const hubs = await fetchMultimodalHubsNear({ lat, lng, radiusKm: 8, limit: 14 });
      setMultimodalHubs(hubs);
    } catch {
      setMultimodalHubs([]);
    } finally {
      setMultimodalLoading(false);
    }
  };

  const handleExploreCityHub = (hub) => {
    setActiveCityHubId(hub.id);
    loadNearbyBusStopsAt(hub.lat, hub.lng);
    loadMultimodalAround(hub.lat, hub.lng);
  };

  const routeStops = useMemo(() => {
    if (!selectedRoute || !selectedDestination) return [];
    return getTransitUpcomingStops(
      selectedRoute,
      stopsById,
      selectedOrigin?.id,
      selectedDestination.id
    );
  }, [selectedRoute, stopsById, selectedOrigin?.id, selectedDestination]);

  const distanceToDestination = useMemo(() => {
    if (!selectedDestination) return null;

    if (selectedRoute && !selectedDestination.isCustomPin) {
      const routeKm = calculateTransitRouteDistanceKm(
        selectedRoute,
        stopsById,
        selectedOrigin?.id,
        selectedDestination.id
      );
      if (routeKm !== null) {
        return { label: formatDistanceLabel(routeKm), mode: 'Route distance' };
      }
    }

    const originPoint =
      selectedOrigin ||
      (locationState.status === 'success' ? locationState.coords : null);
    if (!originPoint) return null;

    const km = calculateHaversineKm(
      originPoint.lat,
      originPoint.lng,
      selectedDestination.lat,
      selectedDestination.lng
    );
    return km !== null
      ? { label: formatDistanceLabel(km), mode: 'Straight-line' }
      : null;
  }, [
    selectedDestination,
    selectedRoute,
    stopsById,
    selectedOrigin,
    locationState,
  ]);

  const mapCenterRef =
    selectedDestination ||
    (locationState.status === 'success' && locationState.coords
      ? locationState.coords
      : nearbyStopsState.refCoords || { lat: 13.06, lng: 80.22 });

  const visibleMapStops = useMemo(() => {
    const localNearby = getNearbyStops(
      allStops,
      mapCenterRef.lat,
      mapCenterRef.lng,
      45
    );
    const merged = new Map();
    for (const h of multimodalHubs) merged.set(h.id, h);
    for (const s of nearbyStopsState.stops) merged.set(s.id, s);
    for (const s of localNearby) merged.set(s.id, s);
    return Array.from(merged.values());
  }, [allStops, multimodalHubs, nearbyStopsState.stops, mapCenterRef.lat, mapCenterRef.lng]);

  const nearbySidebarStops = useMemo(() => {
    const sourceList =
      nearbyStopsState.status === 'ready' && nearbyStopsState.stops.length > 0
        ? nearbyStopsState.stops
        : visibleMapStops;

    return sourceList.slice(0, 8).map((stop) => {
      const distKm = calculateHaversineKm(
        mapCenterRef.lat,
        mapCenterRef.lng,
        stop.lat,
        stop.lng
      );
      return {
        ...stop,
        distanceKm: distKm,
        walkingMins: estimateWalkingMinutes(distKm),
        bearing: calculateCompassBearing(
          mapCenterRef.lat,
          mapCenterRef.lng,
          stop.lat,
          stop.lng
        ),
      };
    });
  }, [nearbyStopsState, visibleMapStops, mapCenterRef.lat, mapCenterRef.lng]);

  const handleMapTap = (lat, lng) => {
    selectDestination({
      id: `custom-pin-${lat.toFixed(4)}-${lng.toFixed(4)}`,
      name: `Pinned Destination (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      area: 'Manual Map Selection',
      city: 'Custom Pin',
      category: 'custom_pin',
      lat,
      lng,
      isCustomPin: true,
      isDemo: false,
      dataSource: 'User Map Pin',
    });
  };

  const hasRealGtfs = cityDatasetState.status === 'ready';

  return (
    <section className="map-page">
      <div className="container map-page-stack">
        <div className="map-top-bar">
          <div>
            <div className="map-heading-row">
              <h1 className="map-title">Interactive Pan-India Transit Map</h1>
              <span className="badge badge-green">
                {nearbyStopsState.source === 'openstreetmap-live'
                  ? 'OPENSTREETMAP LIVE • PAN-INDIA'
                  : hasRealGtfs
                    ? 'MTC GTFS + OPENSTREETMAP'
                    : 'OPENSTREETMAP'}
              </span>
            </div>
            <p className="map-subtitle">
              Tap any bus stop marker or tap anywhere on the map to pin your
              destination or discover nearby bus stops across India.
            </p>
          </div>

          <div className="map-top-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={requestLocationCheck}
              disabled={locationState.status === 'loading'}
            >
              <LocateFixed size={18} aria-hidden="true" />
              <span>
                {locationState.status === 'loading'
                  ? t.searchBox.checkingLocationBtn
                  : t.searchBox.useLocationBtn}
              </span>
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => loadMultimodalAround(mapCenterRef.lat, mapCenterRef.lng)}
              disabled={multimodalLoading}
            >
              <TrainFront size={18} aria-hidden="true" />
              <span>
                {multimodalLoading ? 'Loading Metro/Rail...' : 'Show Metro & Rail Hubs'}
              </span>
            </button>
            <Link to="/search" className="btn btn-outline">
              <Search size={18} aria-hidden="true" />
              <span>Search &amp; Routes</span>
            </Link>
          </div>
        </div>

        <div className="map-city-bar" role="group" aria-label="Explore transit across Indian cities">
          {MAJOR_INDIA_HUBS.map((hub) => (
            <button
              key={hub.id}
              type="button"
              className={`map-city-pill ${activeCityHubId === hub.id ? 'is-active' : ''}`}
              onClick={() => handleExploreCityHub(hub)}
              title={hub.transitLabel}
            >
              {hub.name}
            </button>
          ))}
        </div>

        {locationState.status === 'error' && locationState.errorKey && (
          <div className="map-alert is-error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{t.locationStatus[locationState.errorKey]}</span>
          </div>
        )}

        <div className="map-layout-grid">
          <div className="map-canvas-col">
            <TransitMap
              stops={visibleMapStops}
              userCoords={locationState.coords}
              selectedOrigin={selectedOrigin}
              selectedDestination={selectedDestination}
              routeStops={routeStops}
              onSelectStop={selectDestination}
              onMapTap={handleMapTap}
              height="480px"
            />
          </div>

          <aside className="map-sidebar-col">
            <div className="map-card">
              <div className="map-card-header">
                <h2 className="map-card-title">Selected Destination</h2>
                {selectedDestination && (
                  <button
                    type="button"
                    className="map-clear-link"
                    onClick={clearDestination}
                  >
                    <X size={15} aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              {selectedDestination ? (
                <div className="map-dest-details">
                  <p className="map-dest-name">
                    <MapPin size={17} aria-hidden="true" />
                    <span>{selectedDestination.name}</span>
                  </p>
                  <p className="map-dest-meta">
                    {selectedDestination.area}, {selectedDestination.city} •{' '}
                    {selectedDestination.dataSource}
                  </p>

                  {distanceToDestination && (
                    <div className="map-distance-pill">
                      <span>{distanceToDestination.mode}:</span>
                      <strong>{distanceToDestination.label}</strong>
                    </div>
                  )}

                  {selectedRoute && (
                    <div className="map-route-pill">
                      <Bus size={15} aria-hidden="true" />
                      <span>
                        Route {selectedRoute.routeNumber} ({routeStops.length}{' '}
                        stops)
                      </span>
                      <button
                        type="button"
                        className="map-route-clear"
                        onClick={clearRoute}
                        aria-label="Clear selected route"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() =>
                      loadNearbyBusStopsAt(
                        selectedDestination.lat,
                        selectedDestination.lng
                      )
                    }
                    disabled={nearbyStopsState.status === 'loading'}
                  >
                    <Compass size={18} aria-hidden="true" />
                    <span>
                      {nearbyStopsState.status === 'loading'
                        ? 'Finding Stops...'
                        : 'Find Bus Stops Around This Pin'}
                    </span>
                  </button>

                  {(() => {
                    const isSaved = savedPlaces.some(
                      (p) => p.id === selectedDestination.id
                    );
                    return (
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() =>
                          isSaved
                            ? deleteSavedPlace(selectedDestination.id)
                            : savePlace(selectedDestination, 'Saved Stop')
                        }
                      >
                        <Bookmark size={18} aria-hidden="true" />
                        <span>{isSaved ? 'Saved in Places' : 'Save Stop'}</span>
                      </button>
                    );
                  })()}

                  <Link to="/journey" className="btn btn-primary map-journey-btn">
                    <Navigation size={18} aria-hidden="true" />
                    <span>Proceed to Journey</span>
                  </Link>
                </div>
              ) : (
                <p className="map-empty-note">
                  No destination selected yet. Tap a blue stop circle or tap
                  anywhere on the map to pin your stop.
                </p>
              )}
            </div>

            <div className="map-card">
              <h2 className="map-card-title">
                Nearby Bus Stops{' '}
                {nearbyStopsState.status === 'loading' ? '(Searching...)' : ''}
              </h2>
              <ul className="map-stop-list">
                {nearbySidebarStops.map((stop) => {
                  const isActive = selectedDestination?.id === stop.id;
                  return (
                    <li key={stop.id}>
                      <button
                        type="button"
                        className={`map-stop-item ${isActive ? 'is-active' : ''}`}
                        onClick={() => selectDestination(stop)}
                      >
                        <span className="map-stop-item-name">{stop.name}</span>
                        <span className="map-stop-item-meta">
                          {stop.dataSource}
                          {stop.distanceKm !== null
                            ? ` • ${formatDistanceLabel(stop.distanceKm)}`
                            : ''}
                          {stop.bearing ? ` (${stop.bearing})` : ''}
                          {stop.walkingMins ? ` • ~${stop.walkingMins} min walk` : ''}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
