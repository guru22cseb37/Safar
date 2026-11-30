import { useState, useEffect } from 'react';
import {
  Eye,
  Ticket,
  ShieldAlert,
  ExternalLink,
  Share2,
  MapPin,
} from 'lucide-react';
import {
  fetchSafetyPlacesApi,
  fetchDestinationLandmarksApi,
} from '../../services/apiClient';
import { estimateBusFare, getOfficialTicketShortcuts } from '../../utils/fareUtils';
import { formatDistanceLabel } from '../../utils/geoUtils';
import './JourneyFeaturePanels.css';

export default function SafetyLandmarksPanel({
  destination,
  currentCoords,
  remainingKm,
  busType = 'ordinary',
}) {
  const [landmarks, setLandmarks] = useState([]);
  const [landmarksLoaded, setLandmarksLoaded] = useState(false);
  const [safetyPlaces, setSafetyPlaces] = useState([]);
  const [safetyLoading, setSafetyLoading] = useState(false);
  const [safetyError, setSafetyError] = useState(null);

  useEffect(() => {
    if (!destination) return undefined;
    let active = true;
    setLandmarksLoaded(false);

    fetchDestinationLandmarksApi({ lat: destination.lat, lng: destination.lng })
      .then((res) => {
        if (active) {
          setLandmarks(Array.isArray(res.landmarks) ? res.landmarks : []);
          setLandmarksLoaded(true);
        }
      })
      .catch(() => {
        if (active) setLandmarksLoaded(true);
      });

    return () => {
      active = false;
    };
  }, [destination?.id, destination?.lat, destination?.lng]);

  const fareInfo = estimateBusFare({
    distanceKm: remainingKm,
    busType,
    city: destination?.city,
    state: destination?.state,
  });
  const ticketShortcuts = getOfficialTicketShortcuts({ city: destination?.city });

  const handleFindSafety = async () => {
    const ref = currentCoords || destination;
    if (!ref) return;
    setSafetyLoading(true);
    setSafetyError(null);
    try {
      const res = await fetchSafetyPlacesApi({ lat: ref.lat, lng: ref.lng });
      setSafetyPlaces(Array.isArray(res.places) ? res.places : []);
    } catch {
      setSafetyError('Could not load nearby police & hospitals right now.');
    } finally {
      setSafetyLoading(false);
    }
  };

  const refCoords = currentCoords || destination;
  const sosWhatsappUrl = refCoords
    ? `https://wa.me/?text=${encodeURIComponent(
        `Safar Emergency Check-In: I am on a bus near https://www.openstreetmap.org/?mlat=${refCoords.lat.toFixed(
          5
        )}&mlon=${refCoords.lng.toFixed(5)} heading to ${destination?.name || 'my stop'}.`
      )}`
    : null;

  const isNearWindowZone = typeof remainingKm === 'number' && remainingKm <= 1.2;

  return (
    <div className="feature-panels-stack">
      <div
        className={`journey-card feature-panel-card ${
          isNearWindowZone ? 'is-landmark-highlight' : ''
        }`}
      >
        <div className="journey-card-header">
          <h2 className="journey-card-title">
            <Eye size={18} aria-hidden="true" />
            <span>Look Out the Window Landmarks</span>
          </h2>
          {isNearWindowZone && (
            <span className="landmark-alert-tag">Look Outside Now</span>
          )}
        </div>
        <p className="feature-subtitle">
          Real OpenStreetMap landmarks within 700 m of <strong>{destination?.name}</strong> so you recognize the stop even at night or in heavy rain.
        </p>

        {!landmarksLoaded ? (
          <p className="feature-empty">Loading visual landmarks near stop...</p>
        ) : landmarks.length === 0 ? (
          <p className="feature-empty">No tagged POIs returned near this stop.</p>
        ) : (
          <ul className="landmarks-grid-list">
            {landmarks.map((lm) => (
              <li key={lm.id} className="landmark-chip-row">
                <MapPin size={14} aria-hidden="true" />
                <div className="landmark-chip-text">
                  <strong>{lm.name}</strong>
                  <span>
                    {lm.kind} · {formatDistanceLabel(lm.distanceKm)} from stop
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="journey-card feature-panel-card">
        <h2 className="journey-card-title">
          <Ticket size={18} aria-hidden="true" />
          <span>Estimated Fare & Official Tickets</span>
        </h2>

        <div className="fare-summary-box">
          <div>
            <div className="fare-amount">{fareInfo.rangeLabel}</div>
            <div className="fare-meta">
              {fareInfo.label} · {fareInfo.stages} stage(s) (Estimated guide)
            </div>
          </div>
          {fareInfo.vidiyalEligible && (
            <span className="vidiyal-badge">
              Vidiyal Payanam Eligible (TN Free Women Ordinary Bus)
            </span>
          )}
        </div>

        <div className="ticket-shortcuts-list">
          {ticketShortcuts.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ticket-shortcut-link"
            >
              <div>
                <strong>{item.label}</strong>
                <span>{item.note}</span>
              </div>
              <ExternalLink size={15} aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>

      <div className="journey-card feature-panel-card is-safety-card">
        <h2 className="journey-card-title">
          <ShieldAlert size={18} aria-hidden="true" />
          <span>Night-Travel Safety & SOS Assistance</span>
        </h2>
        <p className="feature-subtitle">
          Locate the closest Police Stations & 24x7 Hospitals around your live bus position or share your live coordinates manually with family.
        </p>

        <div className="safety-actions-row">
          <button
            type="button"
            className="btn btn-outline safety-find-btn"
            onClick={handleFindSafety}
            disabled={safetyLoading}
          >
            <ShieldAlert size={16} aria-hidden="true" />
            <span>
              {safetyLoading ? 'Searching Nearby Help...' : 'Find Nearest Police & Hospital'}
            </span>
          </button>

          {sosWhatsappUrl && (
            <a
              href={sosWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary safety-find-btn"
            >
              <Share2 size={16} aria-hidden="true" />
              <span>Share Live Location (WhatsApp)</span>
            </a>
          )}
        </div>

        {safetyError && <p className="feature-empty">{safetyError}</p>}

        {safetyPlaces.length > 0 && (
          <ul className="landmarks-grid-list">
            {safetyPlaces.map((pl) => (
              <li key={pl.id} className="landmark-chip-row">
                <ShieldAlert size={14} aria-hidden="true" />
                <div className="landmark-chip-text">
                  <strong>{pl.name}</strong>
                  <span>
                    {pl.kind === 'police' ? 'Police Station' : 'Hospital'} ·{' '}
                    {formatDistanceLabel(pl.distanceKm)} away
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
