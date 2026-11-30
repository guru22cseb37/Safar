import { BellRing, Volume2, Shield, Languages } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './HowItWorks.css';

export default function HowItWorks() {
  const { t } = useApp();
  const featureIcons = [BellRing, Volume2, Shield, Languages];

  return (
    <section className="info-section">
      <div className="container info-stack">
        {/* How Safar Works */}
        <div>
          <div className="section-header">
            <div>
              <h2 className="section-title">{t.howItWorks.title}</h2>
              <p className="section-subtitle">{t.howItWorks.subtitle}</p>
            </div>
          </div>

          <div className="steps-grid">
            {t.howItWorks.steps.map((item) => (
              <div key={item.step} className="step-item">
                <span className="step-number" aria-hidden="true">
                  {item.step}
                </span>
                <h3 className="step-title">{item.title}</h3>
                <p className="step-desc">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Core Features */}
        <div>
          <div className="section-header">
            <div>
              <h2 className="section-title">{t.features.title}</h2>
              <p className="section-subtitle">{t.features.subtitle}</p>
            </div>
          </div>

          <div className="features-grid">
            {t.features.items.map((item, idx) => {
              const Icon = featureIcons[idx % featureIcons.length];
              return (
                <div key={item.title} className="feature-item">
                  <span className="feature-icon-wrap" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h3 className="feature-title">{item.title}</h3>
                    <p className="feature-desc">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
