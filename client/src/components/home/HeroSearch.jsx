import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  LocateFixed,
  Navigation,
  X,
  CheckCircle2,
  AlertCircle,
  BellRing,
  Globe,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import VoiceSearchButton from '../common/VoiceSearchButton';
import { CATEGORY_LABELS } from '../../utils/geoUtils';
import { searchTransitStops } from '../../services/transitDataService';
import { searchIndiaPlacesOnline } from '../../services/nominatimService';
import './HeroSearch.css';

export default function HeroSearch() {
  const navigate = useNavigate();
  const {
    language,
    t,
    allStops,
    cityDatasetState,
    selectedDestination,
    selectDestination,
    clearDestination,
    locationState,
    requestLocationCheck,
  } = useApp();

  const [query, setQuery] = useState(
    selectedDestination ? selectedDestination.name : ''
  );
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [onlineResults, setOnlineResults] = useState([]);
  const [onlineLoading, setOnlineLoading] = useState(false);

  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (selectedDestination) {
      setQuery(selectedDestination.name);
      setValidationError('');
    }
  }, [selectedDestination]);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const gtfsMatches = searchTransitStops(allStops, query, { limit: 6 });

  // Live OpenStreetMap India-wide geocoding for places/cities/hospitals/airports
  useEffect(() => {
    const trimmed = query.trim();
    if (!dropdownOpen || trimmed.length < 3) {
      setOnlineResults([]);
      setOnlineLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setOnlineLoading(true);
      try {
        const res = await searchIndiaPlacesOnline(trimmed, {
          limit: 5,
          signal: controller.signal,
        });
        setOnlineResults(res);
      } catch {
        setOnlineResults([]);
      } finally {
        setOnlineLoading(false);
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, dropdownOpen]);

  const combinedSuggestions = [...gtfsMatches, ...onlineResults];

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    setDropdownOpen(true);
    setValidationError('');
    if (selectedDestination && value !== selectedDestination.name) {
      clearDestination();
    }
  };

  const handleSelectStop = (stop) => {
    selectDestination(stop);
    setQuery(stop.name);
    setDropdownOpen(false);
    setValidationError('');
  };

  const handleClear = () => {
    setQuery('');
    clearDestination();
    setValidationError('');
    setDropdownOpen(false);
    inputRef.current?.focus();
  };

  const handleStartJourney = (e) => {
    e.preventDefault();
    if (!selectedDestination) {
      setValidationError(t.searchBox.selectFirstHint);
      setDropdownOpen(true);
      inputRef.current?.focus();
      return;
    }
    navigate('/journey');
  };

  const alertZones = [
    { distance: '5 km', label: 'Early Warning', tone: 'blue' },
    { distance: '3 km', label: 'Pay Attention', tone: 'yellow' },
    { distance: '1 km', label: 'Prepare to Get Down', tone: 'orange' },
    { distance: '500 m', label: 'Very Close', tone: 'red' },
    { distance: '0 m', label: 'Stop Reached', tone: 'green' },
  ];

  return (
    <section className="hero-section" aria-labelledby="hero-heading">
      <div className="container hero-layout">
        <div className="hero-content">
          <p className="hero-eyebrow">
            {cityDatasetState.status === 'ready'
              ? `MTC Chennai GTFS (${cityDatasetState.metadata?.stopCount?.toLocaleString()} stops) + Live OpenStreetMap India Search`
              : 'Loading Verified Transit Data & Live OpenStreetMap Search...'}
          </p>
          <h1 id="hero-heading" className="hero-title">
            {t.hero.title}
          </h1>
          <p className="hero-subtitle">{t.hero.subtitle}</p>
          <p className="hero-no-account">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{t.hero.noAccountNote}</span>
          </p>

          <form
            className="search-panel"
            onSubmit={handleStartJourney}
            noValidate
          >
            <div className="search-panel-top">
              <label htmlFor="destination-search-input" className="search-label">
                {t.searchBox.label}
              </label>
              <span className="badge badge-green">VERIFIED GTFS + OSM</span>
            </div>

            <div className="search-combobox" ref={wrapperRef}>
              <div className="search-input-wrap">
                <Search
                  size={20}
                  className="search-input-icon"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  id="destination-search-input"
                  type="text"
                  className="search-input"
                  value={query}
                  onChange={handleInputChange}
                  onFocus={() => setDropdownOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setDropdownOpen(false);
                    }
                  }}
                  placeholder="Search any bus stop, railway station, hospital, or city in India"
                  role="combobox"
                  aria-expanded={dropdownOpen}
                  aria-controls="destination-suggestions-list"
                  aria-autocomplete="list"
                  autoComplete="off"
                />
                {query && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={handleClear}
                    aria-label={t.searchBox.clearLabel}
                  >
                    <X size={18} />
                  </button>
                )}
                <VoiceSearchButton
                  language={language}
                  onResult={(text) => {
                    setQuery(text);
                    setDropdownOpen(true);
                    inputRef.current?.focus();
                  }}
                />
              </div>

              {dropdownOpen && (
                <div className="suggestions-dropdown">
                  <div
                    className="suggestions-header"
                    style={{
                      backgroundColor: '#eff6ff',
                      color: '#1e3a8a',
                      borderBottomColor: '#bfdbfe',
                    }}
                  >
                    <span>
                      {onlineLoading
                        ? 'Searching OpenStreetMap across India...'
                        : 'Real MTC Chennai GTFS stops & OpenStreetMap India places'}
                    </span>
                  </div>
                  {combinedSuggestions.length > 0 ? (
                    <ul
                      id="destination-suggestions-list"
                      role="listbox"
                      className="suggestions-list"
                    >
                      {combinedSuggestions.map((stop) => {
                        const isSelected = selectedDestination?.id === stop.id;
                        const isOsm = stop.dataQuality === 'osm-live';
                        return (
                          <li
                            key={stop.id}
                            role="option"
                            aria-selected={isSelected}
                          >
                            <button
                              type="button"
                              className={`suggestion-item ${
                                isSelected ? 'is-selected' : ''
                              }`}
                              onClick={() => handleSelectStop(stop)}
                            >
                              {isOsm ? (
                                <Globe
                                  size={18}
                                  className="suggestion-pin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <MapPin
                                  size={18}
                                  className="suggestion-pin"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="suggestion-main">
                                <span className="suggestion-name">
                                  {language === 'ta' && stop.localName
                                    ? `${stop.localName} — ${stop.name}`
                                    : stop.name}
                                </span>
                                <span className="suggestion-meta">
                                  {stop.area}, {stop.city} •{' '}
                                  {CATEGORY_LABELS[stop.category] || 'Place'} •{' '}
                                  {stop.dataSource}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="suggestions-empty">
                      {onlineLoading
                        ? 'Searching...'
                        : 'Type at least 3 letters to search all of India via OpenStreetMap.'}
                    </p>
                  )}
                </div>
              )}
            </div>

            {selectedDestination && (
              <div className="selected-pill" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>
                  <strong>{t.searchBox.selectedLabel}:</strong>{' '}
                  {selectedDestination.name} ({selectedDestination.city})
                </span>
              </div>
            )}

            {validationError && (
              <div className="search-feedback is-error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{validationError}</span>
              </div>
            )}

            <div className="search-actions">
              <button
                type="button"
                className="btn btn-outline location-btn"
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

              <button type="submit" className="btn btn-primary start-btn">
                <Navigation size={18} aria-hidden="true" />
                <span>{t.searchBox.startJourneyBtn}</span>
              </button>
            </div>

            {locationState.status === 'success' && locationState.coords && (
              <div className="search-feedback is-success" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>
                  {t.locationStatus.successPrefix}:{' '}
                  {locationState.coords.lat.toFixed(4)},{' '}
                  {locationState.coords.lng.toFixed(4)} (
                  {t.locationStatus.accuracyLabel}: ±
                  {locationState.coords.accuracyMeters} m)
                </span>
              </div>
            )}

            {locationState.status === 'error' && locationState.errorKey && (
              <div className="search-feedback is-error" role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{t.locationStatus[locationState.errorKey]}</span>
              </div>
            )}
          </form>
        </div>

        <aside
          className="hero-alert-preview"
          aria-label="Destination alert distance stages"
        >
          <div className="preview-card">
            <div className="preview-header">
              <BellRing size={18} aria-hidden="true" />
              <span>Multi-Stage Stop Alert</span>
            </div>
            <p className="preview-caption">
              Automatic proximity warnings calculated locally on your phone:
            </p>
            <ol className="alert-timeline">
              {alertZones.map((zone) => (
                <li key={zone.distance} className={`timeline-step tone-${zone.tone}`}>
                  <span className="timeline-dot" aria-hidden="true" />
                  <span className="timeline-distance">{zone.distance}</span>
                  <span className="timeline-label">{zone.label}</span>
                </li>
              ))}
            </ol>
            <p className="preview-footnote">
              Real MTC Chennai GTFS + live OpenStreetMap India geocoding.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
