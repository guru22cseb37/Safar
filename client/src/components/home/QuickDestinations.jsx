import { Clock, MapPin, Trash2, Compass, LocateFixed } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CATEGORY_LABELS,
  calculateHaversineKm,
  calculateCompassBearing,
  estimateWalkingMinutes,
} from '../../utils/geoUtils';
import { getPopularTransitHubs } from '../../services/transitDataService';
import './QuickDestinations.css';

export default function QuickDestinations() {
  const {
    language,
    t,
    allStops,
    cityDatasetState,
    selectedOrigin,
    selectOrigin,
    selectedDestination,
    selectDestination,
    recentDestinations,
    clearRecents,
    locationState,
    requestLocationCheck,
    nearbyStopsState,
  } = useApp();

  const popularHubs = getPopularTransitHubs(allStops, 6);
  const hasRealGtfs = cityDatasetState.status === 'ready';

  const hasLiveNearby =
    nearbyStopsState.status === 'ready' && nearbyStopsState.stops.length > 0;

  const refCoords = nearbyStopsState.refCoords || locationState.coords;

  const displayedNearbyStops = (
    hasLiveNearby ? nearbyStopsState.stops.slice(0, 6) : popularHubs.slice(0, 4)
  ).map((stop) => {
    if (refCoords) {
      const distKm =
        typeof stop.distanceKm === 'number'
          ? stop.distanceKm
          : calculateHaversineKm(refCoords.lat, refCoords.lng, stop.lat, stop.lng);
      return {
        ...stop,
        distanceKm: distKm,
        walkingMins: estimateWalkingMinutes(distKm),
        bearing: calculateCompassBearing(
          refCoords.lat,
          refCoords.lng,
          stop.lat,
          stop.lng
        ),
      };
    }
    return { ...stop, distanceKm: null, walkingMins: null, bearing: null };
  });

  const formatDistance = (km) => {
    if (km === null || typeof km !== 'number') return null;
    if (km < 1) {
      return `${Math.round(km * 1000)} ${t.nearby.awayM}`;
    }
    return `${km.toFixed(1)} ${t.nearby.awayKm}`;
  };

  const scrollToSearchTop = (stop) => {
    selectDestination(stop);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sourceBadgeLabel =
    nearbyStopsState.source === 'openstreetmap-live'
      ? 'OPENSTREETMAP LIVE (PAN-INDIA)'
      : nearbyStopsState.source === 'hybrid'
        ? 'MONGODB + OSM LIVE'
        : hasRealGtfs
          ? 'MTC GTFS'
          : 'LOADING';

  return (
    <section className="quick-section">
      <div className="container quick-stack">
        {/* Recently Used Destinations */}
        <div className="quick-block">
          <div className="section-header">
            <div>
              <h2 className="section-title">{t.recent.title}</h2>
              <p className="section-subtitle">{t.recent.subtitle}</p>
            </div>
            {recentDestinations.length > 0 && (
              <button
                type="button"
                className="text-action-btn"
                onClick={clearRecents}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>{t.recent.clearAll}</span>
              </button>
            )}
          </div>

          {recentDestinations.length === 0 ? (
            <div className="empty-box">
              <Clock size={18} aria-hidden="true" />
              <span>{t.recent.empty}</span>
            </div>
          ) : (
            <div className="chip-grid">
              {recentDestinations.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  className={`destination-chip ${
                    selectedDestination?.id === stop.id ? 'is-selected' : ''
                  }`}
                  onClick={() => scrollToSearchTop(stop)}
                >
                  <Clock size={16} aria-hidden="true" />
                  <span>{stop.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Major Real Bus Hubs */}
        <div className="quick-block">
          <div className="section-header">
            <div>
              <h2 className="section-title">Major Chennai Bus Hubs</h2>
              <p className="section-subtitle">
                Busiest MTC interchanges ranked by real GTFS route connections.
              </p>
            </div>
            <span className="badge badge-green">
              {hasRealGtfs ? 'MTC GTFS' : 'LOADING'}
            </span>
          </div>

          {popularHubs.length > 0 ? (
            <div className="chip-grid">
              {popularHubs.map((stop) => (
                <button
                  key={stop.id}
                  type="button"
                  className={`destination-chip ${
                    selectedDestination?.id === stop.id ? 'is-selected' : ''
                  }`}
                  onClick={() => scrollToSearchTop(stop)}
                >
                  <MapPin size={16} aria-hidden="true" />
                  <span>
                    {language === 'ta' && stop.localName
                      ? stop.localName
                      : stop.name}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-box">
              <span>Loading real MTC Chennai transit hubs...</span>
            </div>
          )}
        </div>

        {/* Pan-India Nearby Bus Stops */}
        <div className="quick-block">
          <div className="section-header">
            <div>
              <h2 className="section-title">{t.nearby.title}</h2>
              <p className="section-subtitle">
                {nearbyStopsState.status === 'loading'
                  ? 'Finding real bus stops near your GPS location across India...'
                  : hasLiveNearby
                    ? 'Real bus stops within 2.5 km of your location (with walking time & direction).'
                    : 'Works anywhere in India — tap "Find Stops Near Me" to locate nearby bus stops.'}
              </p>
            </div>
            <div className="nearby-header-actions">
              <span className="badge badge-green">{sourceBadgeLabel}</span>
              <button
                type="button"
                className="text-action-btn"
                onClick={requestLocationCheck}
                disabled={locationState.status === 'loading'}
              >
                <LocateFixed size={15} aria-hidden="true" />
                <span>
                  {locationState.status === 'loading'
                    ? 'Checking GPS...'
                    : 'Find Stops Near Me'}
                </span>
              </button>
            </div>
          </div>

          <div className="nearby-list">
            {displayedNearbyStops.map((stop) => {
              const isSelected = selectedDestination?.id === stop.id;
              const isOrigin = selectedOrigin?.id === stop.id;
              const distText = formatDistance(stop.distanceKm);
              return (
                <div
                  key={stop.id}
                  className={`nearby-row ${isSelected ? 'is-selected' : ''}`}
                >
                  <div className="nearby-info">
                    <div className="nearby-name-line">
                      <Compass
                        size={17}
                        className="nearby-icon"
                        aria-hidden="true"
                      />
                      <span className="nearby-name">
                        {language === 'ta' && stop.localName
                          ? `${stop.localName} (${stop.name})`
                          : stop.name}
                      </span>
                    </div>
                    <p className="nearby-meta">
                      {stop.area}, {stop.city} •{' '}
                      {CATEGORY_LABELS[stop.category] || 'Bus Stop'}
                      {distText ? ` • ${distText}` : ''}
                      {stop.bearing ? ` (${stop.bearing})` : ''}
                      {stop.walkingMins ? ` • ~${stop.walkingMins} min walk` : ''}
                    </p>
                  </div>
                  <div className="nearby-row-btns">
                    <button
                      type="button"
                      className="btn btn-outline nearby-start-btn"
                      onClick={() => selectOrigin(stop)}
                      disabled={isOrigin}
                    >
                      {isOrigin ? 'Start Set' : 'Set Start'}
                    </button>
                    <button
                      type="button"
                      className={`btn ${
                        isSelected ? 'btn-secondary' : 'btn-outline'
                      } nearby-select-btn`}
                      onClick={() => scrollToSearchTop(stop)}
                    >
                      {t.nearby.selectStop}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
