import { useState, useEffect, useCallback } from 'react';
import { Radio, Users, Send, RefreshCw } from 'lucide-react';
import { fetchCrowdSightings, postCrowdSighting } from '../../services/apiClient';
import { formatDistanceLabel } from '../../utils/geoUtils';
import './JourneyFeaturePanels.css';

const CROWD_LABELS = {
  seats_free: 'Seats Available',
  standing: 'Standing Room',
  packed: 'Very Crowded',
};

const BUS_TYPE_LABELS = {
  ordinary: 'Ordinary',
  express: 'Express',
  deluxe: 'Deluxe',
  ac: 'AC / Volvo',
};

export default function CrowdBusPanel({
  destination,
  selectedRoute,
  currentCoords,
  onBusTypeChange,
}) {
  const [routeInput, setRouteInput] = useState(selectedRoute?.routeNumber || '');
  const [crowdLevel, setCrowdLevel] = useState('seats_free');
  const [busType, setBusType] = useState('ordinary');
  const [sightings, setSightings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (selectedRoute?.routeNumber) {
      setRouteInput(selectedRoute.routeNumber);
    }
  }, [selectedRoute?.routeNumber]);

  const loadSightings = useCallback(async () => {
    const ref = currentCoords || destination;
    if (!ref) return;
    setLoading(true);
    try {
      const list = await fetchCrowdSightings({
        routeNumber: selectedRoute?.routeNumber || routeInput.trim(),
        lat: ref.lat,
        lng: ref.lng,
      });
      setSightings(list);
    } finally {
      setLoading(false);
    }
  }, [currentCoords, destination, selectedRoute?.routeNumber, routeInput]);

  useEffect(() => {
    loadSightings();
  }, [loadSightings]);

  const handleCheckIn = async (e) => {
    e.preventDefault();
    const cleanedRoute = routeInput.trim().toUpperCase();
    const ref = currentCoords || destination;
    if (!cleanedRoute || !ref) {
      setFeedback('Enter a route number (e.g. 21G, 570, 500A) to share.');
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await postCrowdSighting({
        routeNumber: cleanedRoute,
        stopId: destination?.id || '',
        stopName: destination?.name || '',
        heading: destination?.name || '',
        city: destination?.city || 'India',
        crowdLevel,
        busType,
        lat: ref.lat,
        lng: ref.lng,
      });
      setFeedback(`Live ping shared for Route ${cleanedRoute} (visible for 15 mins).`);
      await loadSightings();
    } catch (err) {
      setFeedback(err.message || 'Could not post live bus check-in right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="journey-card feature-panel-card">
      <div className="journey-card-header">
        <h2 className="journey-card-title">
          <Radio size={18} aria-hidden="true" />
          <span>Live Crowd Bus Radar (Pan-India)</span>
        </h2>
        <button
          type="button"
          className="feature-refresh-btn"
          onClick={loadSightings}
          disabled={loading}
          aria-label="Refresh crowd bus sightings"
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      <p className="feature-subtitle">
        Help fellow passengers anywhere in India know which bus is running, how crowded it is, and share your live check-in (auto-expires in 15 mins).
      </p>

      <form className="crowd-checkin-form" onSubmit={handleCheckIn}>
        <div className="crowd-form-row">
          <input
            type="text"
            className="crowd-route-input"
            value={routeInput}
            onChange={(e) => setRouteInput(e.target.value)}
            placeholder="Bus No (e.g. 21G, M70)"
            aria-label="Bus route number"
            maxLength={24}
          />
          <select
            className="crowd-select"
            value={busType}
            onChange={(e) => {
              setBusType(e.target.value);
              onBusTypeChange?.(e.target.value);
            }}
            aria-label="Bus service type"
          >
            <option value="ordinary">Ordinary Bus</option>
            <option value="express">Express Bus</option>
            <option value="deluxe">Deluxe Bus</option>
            <option value="ac">AC / Volvo</option>
          </select>
        </div>

        <div className="crowd-pills" role="group" aria-label="Crowd level">
          {Object.entries(CROWD_LABELS).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`crowd-pill ${crowdLevel === key ? 'is-selected' : ''}`}
              onClick={() => setCrowdLevel(key)}
            >
              <Users size={13} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <button
          type="submit"
          className="btn btn-primary crowd-submit-btn"
          disabled={submitting}
        >
          <Send size={15} aria-hidden="true" />
          <span>{submitting ? 'Sharing Live Bus...' : "I'm On This Bus — Share Live"}</span>
        </button>

        {feedback && (
          <p className="feature-feedback" role="status">
            {feedback}
          </p>
        )}
      </form>

      <div className="sightings-list-wrap">
        <div className="sightings-list-title">
          Recent Live Bus Sightings ({sightings.length})
        </div>
        {sightings.length === 0 ? (
          <p className="feature-empty">
            No live passenger check-ins in the last 15 minutes around this route yet. Be the first to share above!
          </p>
        ) : (
          <ul className="sightings-list">
            {sightings.slice(0, 6).map((item) => (
              <li key={item._id || `${item.routeNumber}-${item.createdAt}`} className="sighting-item">
                <div className="sighting-main">
                  <span className="sighting-route">{item.routeNumber}</span>
                  <span className={`sighting-crowd crowd-${item.crowdLevel}`}>
                    {CROWD_LABELS[item.crowdLevel] || 'Seats Available'}
                  </span>
                  <span className="sighting-type">
                    {BUS_TYPE_LABELS[item.busType] || item.busType}
                  </span>
                </div>
                <div className="sighting-meta">
                  {item.heading ? <span>To {item.heading} · </span> : null}
                  <span>{item.ageMinutes <= 0 ? 'Just now' : `${item.ageMinutes}m ago`}</span>
                  {typeof item.distanceKm === 'number' && (
                    <span> · {formatDistanceLabel(item.distanceKm)} away</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
