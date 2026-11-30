import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe,
  Accessibility,
  Shield,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Bell,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUPPORTED_LANGUAGES } from '../services/alertOutputService';
import './ProfilePage.css';

export default function ProfilePage() {
  const {
    language,
    setLanguage,
    accessibility,
    updateAccessibility,
    openOnboarding,
    recentDestinations,
    savedPlaces,
    alertHistoryLog,
    deleteAllLocalUserData,
  } = useApp();

  const [dataClearedMessage, setDataClearedMessage] = useState(false);

  const toggleAccessibility = (key) => {
    updateAccessibility((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleDeleteAllData = () => {
    deleteAllLocalUserData();
    setDataClearedMessage(true);
  };

  return (
    <section className="profile-page">
      <div className="container profile-grid">
        <div className="profile-col">
          <div className="profile-header">
            <h1 className="profile-title">Language, Accessibility &amp; Settings</h1>
            <p className="profile-subtitle">
              Safar works without an account. Customize language, voice alerts,
              text size, contrast, and local data privacy here.
            </p>
          </div>

          <div className="profile-card">
            <div className="profile-card-head">
              <Globe size={20} aria-hidden="true" />
              <h2>Language &amp; Voice Pack (6 Indian Languages)</h2>
            </div>

            <div className="profile-lang-row">
              {SUPPORTED_LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  className={`btn ${
                    language === lang.code ? 'btn-secondary' : 'btn-outline'
                  }`}
                  onClick={() => setLanguage(lang.code)}
                >
                  {lang.nativeLabel} ({lang.label})
                </button>
              ))}
            </div>
          </div>

          <div className="profile-card">
            <div className="profile-card-head">
              <Accessibility size={20} aria-hidden="true" />
              <h2>Accessibility &amp; Readability</h2>
            </div>

            <div className="profile-toggles">
              <label className="profile-toggle-row">
                <div>
                  <strong>Large Text (Senior-Friendly Mode)</strong>
                  <span>Increases text and button sizing across the app</span>
                </div>
                <input
                  type="checkbox"
                  checked={accessibility.largeText}
                  onChange={() => toggleAccessibility('largeText')}
                />
              </label>

              <label className="profile-toggle-row">
                <div>
                  <strong>High Contrast Borders &amp; Labels</strong>
                  <span>Strengthens card borders and secondary text contrast</span>
                </div>
                <input
                  type="checkbox"
                  checked={accessibility.highContrast}
                  onChange={() => toggleAccessibility('highContrast')}
                />
              </label>

              <label className="profile-toggle-row">
                <div>
                  <strong>Reduce Motion</strong>
                  <span>Minimizes transitions and smooth scrolling</span>
                </div>
                <input
                  type="checkbox"
                  checked={accessibility.reducedMotion}
                  onChange={() => toggleAccessibility('reducedMotion')}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="profile-col">
          <div className="profile-card">
            <div className="profile-card-head">
              <Bell size={20} aria-hidden="true" />
              <h2>Alerts &amp; Welcome Guide</h2>
            </div>
            <p className="profile-note">
              Configure City vs Highway Wake-Up distances, voice announcements,
              or replay the onboarding guide.
            </p>
            <div className="profile-actions-row">
              <Link to="/notifications" className="btn btn-outline">
                <Bell size={18} aria-hidden="true" />
                <span>Notification Settings</span>
              </Link>
              <button
                type="button"
                className="btn btn-outline"
                onClick={openOnboarding}
              >
                <RotateCcw size={18} aria-hidden="true" />
                <span>Replay Onboarding Guide</span>
              </button>
            </div>
          </div>

          <div className="profile-card">
            <div className="profile-card-head">
              <Shield size={20} aria-hidden="true" />
              <h2>Privacy &amp; Local Journey Data</h2>
            </div>
            <p className="profile-note">
              Safar never stores continuous GPS location history on any server.
              Only your convenience lists stay in your browser:
            </p>

            <ul className="privacy-stats-list">
              <li>
                <span>Recently Used Destinations</span>
                <strong>{recentDestinations.length}</strong>
              </li>
              <li>
                <span>Saved Places</span>
                <strong>{savedPlaces.length}</strong>
              </li>
              <li>
                <span>Alert History Entries</span>
                <strong>{alertHistoryLog.length}</strong>
              </li>
            </ul>

            {dataClearedMessage && (
              <div className="privacy-cleared-banner" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>
                  All local saved places, recent destinations, and alert history
                  have been deleted from this device.
                </span>
              </div>
            )}

            <button
              type="button"
              className="btn btn-outline delete-data-btn"
              onClick={handleDeleteAllData}
            >
              <Trash2 size={18} aria-hidden="true" />
              <span>Delete All Local Journey &amp; Saved Data</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
