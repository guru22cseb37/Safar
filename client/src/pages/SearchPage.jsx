import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  LocateFixed,
  MapPin,
  Bus,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Map as MapIcon,
  Navigation,
  Compass,
  X,
  Database,
  Bookmark,
  Globe,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import VoiceSearchButton from '../components/common/VoiceSearchButton';
import {
  CATEGORY_LABELS,
  calculateHaversineKm,
  formatDistanceLabel,
} from '../utils/geoUtils';
import {
  getPopularTransitHubs,
  searchTransitStops,
  findTransitRoutes,
  findTransferRoutes,
  getTransitUpcomingStops,
  calculateTransitRouteDistanceKm,
} from '../services/transitDataService';
import { searchIndiaPlacesOnline } from '../services/nominatimService';
import StopTipsPanel from '../components/journey/StopTipsPanel';
import './SearchPage.css';

const FILTER_CATEGORIES = [
  'all',
  'bus_stop',
  'railway',
  'airport',
  'hospital',
  'college',
  'landmark',
  'city',
];

export default function SearchPage() {
  const {
    language,
    t,
    cityDatasetState,
    allStops,
    allRoutes,
    stopsById,
    selectedOrigin,
    selectOrigin,
    clearOrigin,
    selectedDestination,
    selectDestination,
    clearDestination,
    selectedRoute,
    selectRoute,
    clearRoute,
    savedPlaces,
    savePlace,
    deleteSavedPlace,
    locationState,
    requestLocationCheck,
    loadNearbyBusStopsAt,
    nearbyStopsState,
  } = useApp();

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeCity, setActiveCity] = useState('all');
  const [onlinePlaces, setOnlinePlaces] = useState([]);
  const [onlineSearching, setOnlineSearching] = useState(false);

  const popularHubs = useMemo(() => getPopularTransitHubs(allStops, 8), [allStops]);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(allStops.map((s) => s.city)));
    return ['all', ...unique];
  }, [allStops]);

  const gtfsStops = useMemo(() => {
    return searchTransitStops(allStops, query, {
      category: activeCategory,
      city: activeCity,
      limit: 30,
    });
  }, [allStops, query, activeCategory, activeCity]);

  // Live OpenStreetMap Nominatim search across all of India
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setOnlinePlaces([]);
      setOnlineSearching(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setOnlineSearching(true);
      try {
        const results = await searchIndiaPlacesOnline(trimmed, {
          limit: 8,
          signal: controller.signal,
        });
        setOnlinePlaces(
          results.filter((item) => {
            if (activeCategory !== 'all' && item.category !== activeCategory) {
              return false;
            }
            if (
              activeCity !== 'all' &&
              item.city.toLowerCase() !== activeCity.toLowerCase()
            ) {
              return false;
            }
            return true;
          })
        );
      } catch {
        setOnlinePlaces([]);
      } finally {
        setOnlineSearching(false);
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, activeCategory, activeCity]);

  const filteredStops = useMemo(() => {
    const seen = new Set(gtfsStops.map((s) => s.id));
    const extra = onlinePlaces.filter((p) => !seen.has(p.id));
    return [...gtfsStops, ...extra];
  }, [gtfsStops, onlinePlaces]);

  const matchingRoutes = useMemo(() => {
    if (!selectedDestination || selectedDestination.isCustomPin) return [];
    return findTransitRoutes(
      allRoutes,
      selectedOrigin?.id,
      selectedDestination.id,
      20
    );
  }, [allRoutes, selectedOrigin?.id, selectedDestination]);

  const transferRoutes = useMemo(() => {
    if (
      matchingRoutes.length > 0 ||
      !selectedOrigin ||
      selectedOrigin.isGps ||
      !selectedDestination ||
      selectedDestination.isCustomPin
    ) {
      return [];
    }
    return findTransferRoutes(
      allRoutes,
      stopsById,
      selectedOrigin.id,
      selectedDestination.id,
      4
    );
  }, [matchingRoutes.length, allRoutes, stopsById, selectedOrigin, selectedDestination]);

  const activeRouteStops = useMemo(() => {
    if (!selectedRoute || !selectedDestination) return [];
    return getTransitUpcomingStops(
      selectedRoute,
      stopsById,
      selectedOrigin?.id,
      selectedDestination.id
    );
  }, [selectedRoute, stopsById, selectedOrigin?.id, selectedDestination]);

  const straightDistanceKm = useMemo(() => {
    const originPoint =
      selectedOrigin ||
      (locationState.status === 'success' ? locationState.coords : null);
    if (!originPoint || !selectedDestination) return null;
    return calculateHaversineKm(
      originPoint.lat,
      originPoint.lng,
      selectedDestination.lat,
      selectedDestination.lng
    );
  }, [selectedOrigin, locationState, selectedDestination]);

  const handleOriginSelectChange = (e) => {
    const val = e.target.value;
    if (!val) {
      clearOrigin();
      return;
    }
    if (val === 'gps-current' && locationState.coords) {
      selectOrigin({
        id: 'gps-current',
        name: 'Current GPS Location',
        area: `±${locationState.coords.accuracyMeters} m`,
        city: 'GPS',
        lat: locationState.coords.lat,
        lng: locationState.coords.lng,
        isGps: true,
      });
      return;
    }
    const found = stopsById.get(val);
    if (found) selectOrigin(found);
  };

  const hasRealGtfs = cityDatasetState.status === 'ready';

  return (
    <section className="search-page">
      <div className="container search-page-grid">
        <div className="search-col-main">
          <div className="page-header-block">
            <div className="page-title-row">
              <h1 className="page-title">Destination &amp; Route Search</h1>
              <span className="badge badge-green">
                {hasRealGtfs
                  ? `MTC GTFS (${cityDatasetState.metadata?.stopCount?.toLocaleString()} STOPS) + OSM INDIA`
                  : 'OSM INDIA LIVE SEARCH'}
              </span>
            </div>
            <p className="page-subtitle">
              Search real MTC Chennai bus stops &amp; routes, plus any place
              across India via OpenStreetMap.{' '}
              <Link to="/about" className="inline-data-link">
                <Database size={14} aria-hidden="true" />
                <span>Dataset &amp; Importer</span>
              </Link>
            </p>
          </div>

          {/* Step 1: Starting Location */}
          <div className="panel-card">
            <h2 className="panel-heading">1. Starting Location (Optional)</h2>
            <div className="origin-controls">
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

              <select
                aria-label="Select starting bus hub"
                className="origin-select"
                value={selectedOrigin?.id || ''}
                onChange={handleOriginSelectChange}
              >
                <option value="">
                  -- Major hub or tap &ldquo;Set Start&rdquo; below --
                </option>
                {locationState.status === 'success' && locationState.coords && (
                  <option value="gps-current">
                    Current GPS Location (±{locationState.coords.accuracyMeters}{' '}
                    m)
                  </option>
                )}
                {selectedOrigin &&
                  !selectedOrigin.isGps &&
                  !popularHubs.some((h) => h.id === selectedOrigin.id) && (
                    <option value={selectedOrigin.id}>
                      {selectedOrigin.name} ({selectedOrigin.city})
                    </option>
                  )}
                {popularHubs.map((stop) => (
                  <option key={stop.id} value={stop.id}>
                    {stop.name} ({stop.routeIds?.length || 0} routes)
                  </option>
                ))}
              </select>
            </div>

            {locationState.status === 'error' && locationState.errorKey && (
              <div className="inline-alert is-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" />
                <span>{t.locationStatus[locationState.errorKey]}</span>
              </div>
            )}

            {selectedOrigin && (
              <div className="inline-alert is-info">
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>
                  <strong>Start:</strong> {selectedOrigin.name}
                </span>
                <button
                  type="button"
                  className="inline-clear-btn"
                  onClick={clearOrigin}
                  aria-label="Clear starting location"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>

          {/* Step 2: Destination Search */}
          <div className="panel-card">
            <h2 className="panel-heading">2. Find Your Destination Stop</h2>

            <div className="search-filter-bar">
              <div className="search-field-wrap">
                <Search
                  size={19}
                  className="search-field-icon"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  className="search-field-input"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search Chennai bus stops or any place in India (3+ letters)..."
                  aria-label="Search destinations"
                />
                {query && (
                  <button
                    type="button"
                    className="search-field-clear"
                    onClick={() => setQuery('')}
                    aria-label="Clear search query"
                  >
                    <X size={17} />
                  </button>
                )}
                <VoiceSearchButton
                  onResult={(text) => setQuery(text)}
                />
              </div>

              <select
                aria-label="Filter by city"
                className="city-select"
                value={activeCity}
                onChange={(e) => setActiveCity(e.target.value)}
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c === 'all' ? 'All India' : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="category-pills" role="group" aria-label="Filter by category">
              {FILTER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cat-pill ${
                    activeCategory === cat ? 'is-active' : ''
                  }`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            {onlineSearching && (
              <p style={{ fontSize: '0.86rem', color: 'var(--color-blue-700)', fontWeight: 600 }}>
                Searching OpenStreetMap across India...
              </p>
            )}

            {filteredStops.length === 0 ? (
              <div className="empty-results">
                <Compass size={22} aria-hidden="true" />
                <p>
                  {onlineSearching
                    ? 'Searching OpenStreetMap...'
                    : `No matching stops found for "${query}". You can also tap any location directly on the Interactive Map.`}
                </p>
              </div>
            ) : (
              <ul className="stop-results-list">
                {filteredStops.map((stop) => {
                  const isSelected = selectedDestination?.id === stop.id;
                  const isOrigin = selectedOrigin?.id === stop.id;
                  const isOsm = stop.dataQuality === 'osm-live';
                  const distKm =
                    selectedOrigin || locationState.coords
                      ? calculateHaversineKm(
                          (selectedOrigin || locationState.coords).lat,
                          (selectedOrigin || locationState.coords).lng,
                          stop.lat,
                          stop.lng
                        )
                      : null;

                  return (
                    <li
                      key={stop.id}
                      className={`stop-result-row ${
                        isSelected ? 'is-selected' : ''
                      }`}
                    >
                      <div className="stop-result-info">
                        <div className="stop-result-title-line">
                          {isOsm ? (
                            <Globe
                              size={17}
                              className="stop-result-pin"
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin
                              size={17}
                              className="stop-result-pin"
                              aria-hidden="true"
                            />
                          )}
                          <span className="stop-result-name">
                            {language === 'ta' && stop.localName
                              ? `${stop.localName} — ${stop.name}`
                              : stop.name}
                          </span>
                        </div>
                        <p className="stop-result-meta">
                          {stop.area}, {stop.city} •{' '}
                          {CATEGORY_LABELS[stop.category] || 'Place'} •{' '}
                          {stop.dataSource}
                          {distKm !== null
                            ? ` • ${formatDistanceLabel(distKm)} straight-line`
                            : ''}
                        </p>
                      </div>

                      <div className="stop-row-actions">
                        <button
                          type="button"
                          className="btn btn-outline stop-origin-btn"
                          onClick={() => selectOrigin(stop)}
                          disabled={isOrigin}
                        >
                          {isOrigin ? 'Start Set' : 'Set Start'}
                        </button>
                        <button
                          type="button"
                          className={`btn ${
                            isSelected ? 'btn-secondary' : 'btn-outline'
                          } stop-select-btn`}
                          onClick={() => selectDestination(stop)}
                        >
                          {isSelected ? 'Destination' : 'Select Stop'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right Column: Selected Destination & Routes */}
        <aside className="search-col-side" aria-label="Route and destination summary">
          <div className="panel-card sticky-summary">
            <div className="summary-top">
              <h2 className="panel-heading">3. Route &amp; Journey Summary</h2>
              {selectedDestination && (
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={clearDestination}
                >
                  Clear
                </button>
              )}
            </div>

            {!selectedDestination ? (
              <div className="summary-empty">
                <p>
                  Select a destination from the list or tap a point on the{' '}
                  <Link to="/map">Interactive Map</Link> to see matching bus
                  routes and distance.
                </p>
              </div>
            ) : (
              <>
                <div className="selected-dest-box">
                  <span className="badge badge-green">DESTINATION READY</span>
                  <h3 className="selected-dest-name">
                    {selectedDestination.name}
                  </h3>
                  <p className="selected-dest-meta">
                    {selectedDestination.area}, {selectedDestination.city} •{' '}
                    {selectedDestination.dataSource}
                  </p>
                  {straightDistanceKm !== null && (
                    <p className="selected-dest-dist">
                      Straight-line distance:{' '}
                      <strong>{formatDistanceLabel(straightDistanceKm)}</strong>
                    </p>
                  )}
                </div>

                <div className="routes-section">
                  <div className="routes-header">
                    <h3 className="routes-title">Available Bus Routes</h3>
                    <span
                      className={`badge ${
                        matchingRoutes.length > 0 ? 'badge-green' : 'badge-blue'
                      }`}
                    >
                      {matchingRoutes.length > 0
                        ? `${matchingRoutes.length} MTC ROUTES`
                        : 'DIRECT GPS'}
                    </span>
                  </div>

                  {matchingRoutes.length > 0 ? (
                    <div className="routes-list">
                      {matchingRoutes.map((route) => {
                        const isRouteSelected = selectedRoute?.id === route.id;
                        const routeDist = calculateTransitRouteDistanceKm(
                          route,
                          stopsById,
                          selectedOrigin?.id,
                          selectedDestination.id
                        );
                        return (
                          <button
                            key={route.id}
                            type="button"
                            className={`route-option-card ${
                              isRouteSelected ? 'is-selected' : ''
                            }`}
                            onClick={() =>
                              isRouteSelected
                                ? clearRoute()
                                : selectRoute(route)
                            }
                          >
                            <div className="route-option-top">
                              <span className="route-num-pill">
                                <Bus size={15} aria-hidden="true" />
                                {route.routeNumber}
                              </span>
                              <span className="route-agency">
                                {route.agency}
                              </span>
                            </div>
                            <p className="route-option-name">{route.name}</p>
                            <p className="route-option-dir">
                              Direction: {route.direction}
                            </p>
                            {routeDist !== null && (
                              <p className="route-option-dist">
                                Route distance: {formatDistanceLabel(routeDist)}{' '}
                                • {route.stopIds.length} stops
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : transferRoutes.length > 0 ? (
                    <div className="routes-list">
                      <p className="transfer-heading">
                        No single direct bus found — <strong>1-Transfer Options:</strong>
                      </p>
                      {transferRoutes.map((xfer) => (
                        <div key={xfer.id} className="transfer-option-card">
                          <div className="transfer-route-line">
                            <span className="route-num-pill">
                              <Bus size={14} aria-hidden="true" />
                              {xfer.firstRoute.routeNumber}
                            </span>
                            <span>→ Transfer at <strong>{xfer.transferStop.name}</strong> →</span>
                            <span className="route-num-pill">
                              <Bus size={14} aria-hidden="true" />
                              {xfer.secondRoute.routeNumber}
                            </span>
                          </div>
                          <p className="route-option-dist">
                            Total ~{xfer.totalStops} stops across 2 buses
                          </p>
                          <div className="transfer-actions">
                            <button
                              type="button"
                              className="btn btn-outline transfer-leg-btn"
                              onClick={() => {
                                selectDestination(xfer.transferStop);
                                selectRoute(xfer.firstRoute);
                              }}
                            >
                              Track Leg 1 (to {xfer.transferStop.name})
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="fallback-box">
                      <p>
                        <strong>Direct Destination Monitoring:</strong> No
                        matching GTFS bus route connects this origin and
                        destination. Safar will monitor real GPS proximity
                        directly to your selected destination coordinates.
                      </p>
                    </div>
                  )}

                  {selectedRoute && activeRouteStops.length > 0 && (
                    <div className="upcoming-stops-box">
                      <h4 className="upcoming-stops-title">
                        Upcoming Stops ({selectedRoute.routeNumber})
                      </h4>
                      <ol className="upcoming-stops-list">
                        {activeRouteStops.map((stop, idx) => (
                          <li
                            key={stop.id}
                            className={
                              stop.id === selectedDestination.id
                                ? 'is-dest'
                                : ''
                            }
                          >
                            <span className="stop-seq">{idx + 1}</span>
                            <span>{stop.name}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                <div className="summary-actions">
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
                  <Link to="/map" className="btn btn-outline">
                    <MapIcon size={18} aria-hidden="true" />
                    <span>View on Map</span>
                  </Link>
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
                        : 'Find Bus Stops Nearby'}
                    </span>
                  </button>
                  <Link to="/journey" className="btn btn-primary">
                    <Navigation size={18} aria-hidden="true" />
                    <span>Proceed to Journey</span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </div>

                {nearbyStopsState.status === 'ready' &&
                  nearbyStopsState.stops.length > 0 && (
                    <div className="upcoming-stops-box" style={{ marginTop: '1rem' }}>
                      <h4 className="upcoming-stops-title">
                        Nearby Bus Stops ({nearbyStopsState.stops.length} found)
                      </h4>
                      <ul className="upcoming-stops-list">
                        {nearbyStopsState.stops.slice(0, 6).map((st) => (
                          <li key={st.id} style={{ justifyContent: 'space-between' }}>
                            <span>{st.name}</span>
                            <button
                              type="button"
                              className="text-link-btn"
                              onClick={() => selectDestination(st)}
                            >
                              Select
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                <div style={{ marginTop: '1.25rem' }}>
                  <StopTipsPanel stop={selectedDestination} />
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
