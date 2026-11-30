import {
  LocateFixed,
  Bell,
  Globe,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SUPPORTED_LANGUAGES } from '../../services/alertOutputService';
import './OnboardingModal.css';

export default function OnboardingModal() {
  const {
    language,
    setLanguage,
    onboardingOpen,
    completeOnboarding,
    locationState,
    requestLocationCheck,
    notificationPermission,
    askNotificationPermission,
  } = useApp();

  if (!onboardingOpen) return null;

  return (
    <div
      className="onboarding-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="onboarding-dialog">
        <div className="onboarding-top">
          <div className="onboarding-brand">
            <img
              src="/safar-logo.png"
              alt="Safar — Never Miss Your Stop."
              className="onboarding-logo-img"
            />
            <h2 id="onboarding-title" className="sr-only">
              {language === 'ta'
                ? 'சஃபருக்கு நல்வரவு (Safar)'
                : 'Welcome to Safar'}
            </h2>
          </div>

          <button
            type="button"
            className="onboarding-close"
            onClick={completeOnboarding}
            aria-label="Close onboarding"
          >
            <X size={20} />
          </button>
        </div>

        {/* Step 1: Language */}
        <div className="onboarding-section">
          <div className="onboarding-label-row">
            <Globe size={18} aria-hidden="true" />
            <span>Choose Language / மொழியைத் தேர்ந்தெடுக்கவும்</span>
          </div>
          <div className="onboarding-lang-row">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`btn ${
                  language === lang.code ? 'btn-secondary' : 'btn-outline'
                }`}
                onClick={() => setLanguage(lang.code)}
              >
                {lang.nativeLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: How Destination Alerts Work */}
        <div className="onboarding-section">
          <h3 className="onboarding-h3">
            {language === 'ta'
              ? 'எச்சரிக்கைகள் செயல்படும் விதம்'
              : 'How Destination Alerts Work'}
          </h3>
          <p className="onboarding-p">
            {language === 'ta'
              ? 'நீங்கள் இறங்கும் நிறுத்தத்தைத் தேர்ந்தெடுக்கவும். 5 கி.மீ, 3 கி.மீ, 1 கி.மீ, 500 மீ மற்றும் நிறுத்த வருகையில் ஒலி, அதிர்வு மற்றும் குரல் எச்சரிக்கை கிடைக்கும்.'
              : 'Select your destination stop before or after boarding. Safar checks distance locally on your phone and warns you at 5 km, 3 km, 1 km, 500 m, and arrival.'}
          </p>
        </div>

        {/* Step 3: GPS & Notification Permissions */}
        <div className="onboarding-perms-grid">
          <div className="onboarding-perm-card">
            <div className="perm-card-head">
              <LocateFixed size={18} aria-hidden="true" />
              <strong>GPS Location During Travel</strong>
            </div>
            <p className="perm-card-text">
              GPS is used only while tracking an active journey to measure
              distance to your stop. Standard browsers may pause GPS if locked
              or minimized.
            </p>
            <button
              type="button"
              className="btn btn-outline perm-btn"
              onClick={requestLocationCheck}
              disabled={locationState.status === 'loading'}
            >
              {locationState.status === 'success' ? (
                <>
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>Location Ready</span>
                </>
              ) : locationState.status === 'loading' ? (
                'Checking GPS...'
              ) : (
                'Allow Location Access'
              )}
            </button>
          </div>

          <div className="onboarding-perm-card">
            <div className="perm-card-head">
              <Bell size={18} aria-hidden="true" />
              <strong>Stop Alert Notifications</strong>
            </div>
            <p className="perm-card-text">
              Allow browser notifications alongside sound, vibration, and voice
              announcements so warnings stand out clearly.
            </p>
            <button
              type="button"
              className="btn btn-outline perm-btn"
              onClick={askNotificationPermission}
              disabled={
                notificationPermission === 'granted' ||
                notificationPermission === 'unsupported'
              }
            >
              {notificationPermission === 'granted' ? (
                <>
                  <CheckCircle2 size={17} aria-hidden="true" />
                  <span>Notifications Allowed</span>
                </>
              ) : notificationPermission === 'unsupported' ? (
                'Notifications Unsupported'
              ) : (
                'Allow Notifications'
              )}
            </button>
          </div>
        </div>

        <div className="onboarding-footer">
          <p className="onboarding-no-acct">
            No account or sign-up is required to use Safar.
          </p>
          <button
            type="button"
            className="btn btn-primary onboarding-continue-btn"
            onClick={completeOnboarding}
          >
            Continue Without Account
          </button>
        </div>
      </div>
    </div>
  );
}
