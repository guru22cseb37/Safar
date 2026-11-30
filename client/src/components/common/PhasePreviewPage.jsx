import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import './PhasePreviewPage.css';

export default function PhasePreviewPage({
  title,
  phaseLabel,
  description,
  plannedFeatures = [],
  children,
}) {
  return (
    <section className="phase-page">
      <div className="container">
        <div className="phase-card">
          <div className="phase-badge-row">
            <span className="badge badge-blue">
              <Layers size={14} aria-hidden="true" />
              <span>{phaseLabel}</span>
            </span>
          </div>

          <h1 className="phase-title">{title}</h1>
          <p className="phase-desc">{description}</p>

          {children}

          {plannedFeatures.length > 0 && (
            <div className="phase-scope-box">
              <h2 className="phase-scope-heading">Planned in this module</h2>
              <ul className="phase-scope-list">
                {plannedFeatures.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="phase-actions">
            <Link to="/" className="btn btn-outline">
              <ArrowLeft size={18} aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
