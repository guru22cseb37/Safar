import { ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './SafetyDisclosure.css';

export default function SafetyDisclosure() {
  const { t } = useApp();

  return (
    <section className="safety-section" aria-labelledby="safety-heading">
      <div className="container">
        <div className="safety-panel">
          <div className="safety-title-row">
            <ShieldAlert size={24} className="safety-icon" aria-hidden="true" />
            <h2 id="safety-heading" className="safety-title">
              {t.safety.title}
            </h2>
          </div>

          <div className="safety-grid">
            {t.safety.points.map((point) => (
              <div key={point.heading} className="safety-point">
                <h3 className="safety-point-heading">{point.heading}</h3>
                <p className="safety-point-text">{point.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
