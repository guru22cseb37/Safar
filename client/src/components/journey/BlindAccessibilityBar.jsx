import { useEffect, useRef, useState } from 'react';
import { Volume2, MapPin, Megaphone, Contrast } from 'lucide-react';
import {
  speakAccessible,
  vibratePattern,
  getAccessibleMessage,
} from '../../services/accessibilityService';
import './BlindAccessibilityBar.css';

export default function BlindAccessibilityBar({
  destinationName = '',
  currentArea = '',
  remainingKm = null,
  language = 'en',
}) {
  const [eyesFree, setEyesFree] = useState(false);
  const [highContrast, setHighContrast] = useState(() => {
    try {
      return localStorage.getItem('safar_high_contrast') === '1';
    } catch {
      return false;
    }
  });
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const lastSpokenKmRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle('safar-high-contrast', highContrast);
    try {
      localStorage.setItem('safar_high_contrast', highContrast ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [highContrast]);

  // Automatic spoken distance updates when Eyes-Free mode is active
  useEffect(() => {
    if (!eyesFree || !Number.isFinite(remainingKm) || !destinationName) return;

    const prevKm = lastSpokenKmRef.current;
    const crossedThreshold =
      prevKm === null ||
      Math.abs(prevKm - remainingKm) >= 0.5 ||
      (remainingKm <= 0.3 && prevKm > 0.3);

    if (crossedThreshold) {
      lastSpokenKmRef.current = remainingKm;
      if (remainingKm <= 0.3) {
        vibratePattern('arriving');
        const msg = getAccessibleMessage(
          'approaching',
          { destination: destinationName, distanceKm: remainingKm },
          language
        );
        setLiveAnnouncement(msg);
        speakAccessible(msg, language);
      } else if (remainingKm <= 1.0) {
        vibratePattern('near');
        const msg = getAccessibleMessage(
          'where_am_i',
          { destination: destinationName, area: currentArea, distanceKm: remainingKm },
          language
        );
        setLiveAnnouncement(msg);
        speakAccessible(msg, language);
      } else {
        vibratePattern('far');
        const msg = getAccessibleMessage(
          'where_am_i',
          { destination: destinationName, area: currentArea, distanceKm: remainingKm },
          language
        );
        setLiveAnnouncement(msg);
        speakAccessible(msg, language);
      }
    }
  }, [eyesFree, remainingKm, destinationName, currentArea, language]);

  const handleToggleEyesFree = () => {
    const next = !eyesFree;
    setEyesFree(next);
    vibratePattern('tap');
    const msg = getAccessibleMessage(next ? 'eyes_free_on' : 'eyes_free_off', {}, language);
    setLiveAnnouncement(msg);
    speakAccessible(msg, language);
  };

  const handleWhereAmI = () => {
    vibratePattern('tap');
    const msg = getAccessibleMessage(
      'where_am_i',
      { destination: destinationName, area: currentArea, distanceKm: remainingKm },
      language
    );
    setLiveAnnouncement(msg);
    speakAccessible(msg, language);
  };

  const handleConductorHelp = () => {
    vibratePattern('near');
    const msg = getAccessibleMessage(
      'conductor_help',
      { destination: destinationName },
      language
    );
    setLiveAnnouncement(msg);
    speakAccessible(msg, language);
  };

  return (
    <section
      className="blind-access-bar"
      aria-label="Accessibility controls for blind and low-vision passengers"
    >
      <div className="blind-access-grid">
        <button
          type="button"
          className={`blind-access-btn ${eyesFree ? 'is-active' : ''}`}
          onClick={handleToggleEyesFree}
          aria-pressed={eyesFree}
        >
          <Volume2 size={20} aria-hidden="true" />
          <span>{eyesFree ? 'Eyes-Free: ON' : 'Eyes-Free Audio'}</span>
        </button>

        <button
          type="button"
          className="blind-access-btn"
          onClick={handleWhereAmI}
        >
          <MapPin size={20} aria-hidden="true" />
          <span>Where Am I?</span>
        </button>

        <button
          type="button"
          className="blind-access-btn"
          onClick={handleConductorHelp}
        >
          <Megaphone size={20} aria-hidden="true" />
          <span>Ask Conductor</span>
        </button>

        <button
          type="button"
          className={`blind-access-btn ${highContrast ? 'is-active' : ''}`}
          onClick={() => {
            vibratePattern('tap');
            setHighContrast((prev) => !prev);
          }}
          aria-pressed={highContrast}
        >
          <Contrast size={20} aria-hidden="true" />
          <span>{highContrast ? 'High Contrast: ON' : 'High Contrast'}</span>
        </button>
      </div>

      <div className="sr-only" aria-live="assertive" role="status">
        {liveAnnouncement}
      </div>
    </section>
  );
}
