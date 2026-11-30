import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  BookmarkPlus,
  Trash2,
  Navigation,
  MapPin,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { searchTransitStops } from '../services/transitDataService';
import './SavedPage.css';

const QUICK_LABELS = ['Home', 'Work / College', 'Hometown Stand', 'Hospital', 'Regular Stop'];

export default function SavedPage() {
  const navigate = useNavigate();
  const {
    allStops,
    selectedDestination,
    selectDestination,
    savedPlaces,
    savePlace,
    deleteSavedPlace,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [labelChoice, setLabelChoice] = useState('Home');

  const candidateStops = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchTransitStops(allStops, searchQuery, { limit: 6 });
  }, [allStops, searchQuery]);

  const handleUseStop = (stop, goToJourney = false) => {
    selectDestination(stop);
    navigate(goToJourney ? '/journey' : '/');
  };

  return (
    <section className="saved-page">
      <div className="container saved-grid">
        <div className="saved-col">
          <div className="saved-header">
            <h1 className="saved-title">Saved Places</h1>
            <p className="saved-subtitle">
              Save your regular bus stops locally on this device for one-tap
              journey setup — no account needed.
            </p>
          </div>

          {selectedDestination && (
            <div className="saved-quick-banner">
              <div>
                <span className="saved-quick-eyebrow">Currently Selected</span>
                <p className="saved-quick-name">{selectedDestination.name}</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => savePlace(selectedDestination, labelChoice)}
              >
                <BookmarkPlus size={18} aria-hidden="true" />
                <span>Save as &ldquo;{labelChoice}&rdquo;</span>
              </button>
            </div>
          )}

          {/* Add Any Stop to Saved Places */}
          <div className="saved-card">
            <h2 className="saved-card-title">Add a Bus Stop to Saved Places</h2>

            <div className="saved-label-pills" role="group" aria-label="Choose place label">
              {QUICK_LABELS.map((lbl) => (
                <button
                  key={lbl}
                  type="button"
                  className={`saved-label-pill ${
                    labelChoice === lbl ? 'is-active' : ''
                  }`}
                  onClick={() => setLabelChoice(lbl)}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="saved-search-wrap">
              <Search size={18} className="saved-search-icon" aria-hidden="true" />
              <input
                type="text"
                className="saved-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type stop name to save (e.g. Koyambedu, Adyar Depot)..."
                aria-label="Search stops to save"
              />
            </div>

            {candidateStops.length > 0 && (
              <ul className="saved-candidates-list">
                {candidateStops.map((stop) => (
                  <li key={stop.id} className="saved-candidate-row">
                    <div>
                      <strong>{stop.name}</strong>
                      <span>
                        {stop.area}, {stop.city}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline saved-add-btn"
                      onClick={() => {
                        savePlace(stop, labelChoice);
                        setSearchQuery('');
                      }}
                    >
                      <BookmarkPlus size={16} aria-hidden="true" />
                      <span>Save</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="saved-col">
          <div className="saved-card">
            <h2 className="saved-card-title">
              <Bookmark size={18} aria-hidden="true" />
              <span>Your Saved Stops ({savedPlaces.length})</span>
            </h2>

            {savedPlaces.length === 0 ? (
              <p className="saved-empty">
                No saved places yet. Search for a stop on the left or bookmark
                your current destination.
              </p>
            ) : (
              <ul className="saved-places-list">
                {savedPlaces.map((place) => (
                  <li key={place.id} className="saved-place-item">
                    <div className="saved-place-top">
                      <span className="badge badge-blue">{place.savedLabel}</span>
                      <button
                        type="button"
                        className="saved-remove-btn"
                        onClick={() => deleteSavedPlace(place.id)}
                        aria-label={`Remove ${place.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="saved-place-name">
                      <MapPin size={16} aria-hidden="true" />
                      <span>{place.name}</span>
                    </p>
                    <p className="saved-place-meta">
                      {place.area}, {place.city}
                    </p>
                    <div className="saved-place-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => handleUseStop(place, false)}
                      >
                        Select Stop
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => handleUseStop(place, true)}
                      >
                        <Navigation size={16} aria-hidden="true" />
                        <span>Start Journey</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
