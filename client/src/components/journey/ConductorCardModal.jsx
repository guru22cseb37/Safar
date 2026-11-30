import { useState } from 'react';
import { Volume2, X, Bus } from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  CONDUCTOR_PHRASES,
  speakText,
  unlockAudio,
} from '../../services/alertOutputService';
import './ConductorCardModal.css';

export default function ConductorCardModal({
  isOpen,
  onClose,
  destination,
  defaultLanguage = 'en',
}) {
  const [cardLang, setCardLang] = useState(defaultLanguage);

  if (!isOpen || !destination) return null;

  const phraseObj = CONDUCTOR_PHRASES[cardLang] || CONDUCTOR_PHRASES.en;
  const spokenSentence = phraseObj.speakTemplate.replace(
    '{destination}',
    destination.localName && cardLang === 'ta'
      ? destination.localName
      : destination.name
  );

  const handleSpeak = async () => {
    await unlockAudio();
    speakText(spokenSentence, cardLang);
  };

  return (
    <div
      className="conductor-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conductor-card-title"
    >
      <div className="conductor-card">
        <div className="conductor-top">
          <span className="conductor-badge">
            <Bus size={18} aria-hidden="true" />
            <span>CONDUCTOR HELPER CARD</span>
          </span>
          <button
            type="button"
            className="conductor-close-btn"
            onClick={onClose}
            aria-label="Close conductor card"
          >
            <X size={22} />
          </button>
        </div>

        <div className="conductor-lang-pills" role="group" aria-label="Conductor language">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              className={`conductor-lang-pill ${
                cardLang === lang.code ? 'is-active' : ''
              }`}
              onClick={() => setCardLang(lang.code)}
            >
              {lang.nativeLabel}
            </button>
          ))}
        </div>

        <div className="conductor-display-box">
          <p className="conductor-prompt">{phraseObj.prompt}</p>
          <h2 id="conductor-card-title" className="conductor-stop-name">
            {destination.name}
          </h2>
          {destination.localName && (
            <p className="conductor-local-name">{destination.localName}</p>
          )}
          <p className="conductor-area-meta">
            {destination.area}, {destination.city}
          </p>
        </div>

        <div className="conductor-actions">
          <button
            type="button"
            className="btn btn-primary conductor-speak-btn"
            onClick={handleSpeak}
          >
            <Volume2 size={22} aria-hidden="true" />
            <span>Speak to Conductor</span>
          </button>
          <button
            type="button"
            className="btn btn-outline-light conductor-done-btn"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
