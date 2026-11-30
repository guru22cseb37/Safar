import { useEffect, useState } from 'react';
import {
  Hotel,
  Utensils,
  Coffee,
  Cross,
  ShoppingBag,
  Navigation,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { fetchNearbyPlaces } from '../../services/nearbyPlacesService';
import './NearbySpotsPanel.css';

const CATEGORIES = [
  { id: 'all', label: 'All Spots' },
  { id: 'hotels', label: 'Hotels & Stays' },
  { id: 'food', label: 'Food & Cafes' },
  { id: 'hospitals', label: 'Hospitals' },
  { id: 'shopping', label: 'Clothing & Shopping' },
];

function getKindMeta(kind) {
  switch (kind) {
    case 'hotel':
      return { label: 'Hotel / Stay', Icon: Hotel, badgeClass: 'badge-hotel' };
    case 'cafe':
      return { label: 'Cafe / Bakery', Icon: Coffee, badgeClass: 'badge-cafe' };
    case 'food':
      return { label: 'Restaurant / Food', Icon: Utensils, badgeClass: 'badge-food' };
    case 'hospital':
      return { label: 'Hospital / Clinic', Icon: Cross, badgeClass: 'badge-hospital' };
    case 'shopping':
      return { label: 'Clothing & Shopping', Icon: ShoppingBag, badgeClass: 'badge-shopping' };
    default:
      return { label: 'Nearby Spot', Icon: MapPin, badgeClass: 'badge-default' };
  }
}

function formatDistance(distanceKm) {
  if (!Number.isFinite(distanceKm)) return '';
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export default function NearbySpotsPanel({ lat, lng, locationLabel = 'your stop' }) {
  const [category, setCategory] = useState('all');
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadPlaces = async (selectedCategory = category) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchNearbyPlaces({ lat, lng, category: selectedCategory });
      setPlaces(Array.isArray(data.places) ? data.places : []);
    } catch {
      setError('Could not load nearby spots right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlaces(category);
  }, [lat, lng, category]);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  return (
    <section className="nearby-spots-panel" aria-label="Nearby hotels, food, hospitals and shopping">
      <div className="nearby-spots-header">
        <div>
          <h3>Explore Nearby Essentials</h3>
          <p className="nearby-spots-subtitle">
            Hotels, cafes, food spots, hospitals &amp; clothing stores near {locationLabel}
          </p>
        </div>
        <button
          type="button"
          className="nearby-refresh-btn"
          onClick={() => loadPlaces(category)}
          disabled={loading}
          aria-label="Refresh nearby spots"
        >
          <RefreshCw size={15} className={loading ? 'spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="nearby-category-pills" role="tablist" aria-label="Nearby spot categories">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={category === cat.id}
            className={`nearby-pill ${category === cat.id ? 'active' : ''}`}
            onClick={() => setCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {error && <p className="nearby-spots-error">{error}</p>}

      {loading ? (
        <div className="nearby-spots-loading">Finding nearby hotels, cafes, hospitals &amp; shops...</div>
      ) : places.length === 0 ? (
        <div className="nearby-spots-empty">
          No spots found in this category within 4 km. Try &ldquo;All Spots&rdquo; or refresh.
        </div>
      ) : (
        <div className="nearby-spots-grid">
          {places.map((place) => {
            const { label, Icon, badgeClass } = getKindMeta(place.kind);
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
            return (
              <article key={place.id} className="nearby-spot-card">
                <div className="nearby-spot-top">
                  <span className={`nearby-spot-badge ${badgeClass}`}>
                    <Icon size={13} />
                    <span>{label}</span>
                  </span>
                  {Number.isFinite(place.distanceKm) && (
                    <span className="nearby-spot-distance">{formatDistance(place.distanceKm)}</span>
                  )}
                </div>
                <h4 className="nearby-spot-name">{place.name}</h4>
                {place.area && <p className="nearby-spot-area">{place.area}</p>}
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nearby-spot-directions"
                >
                  <Navigation size={14} />
                  <span>Directions</span>
                </a>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
