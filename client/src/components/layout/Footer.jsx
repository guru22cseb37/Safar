import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import './Footer.css';

export default function Footer() {
  const { t } = useApp();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="footer-logo-row">
            <span className="footer-logo-pill">
              <img
                src="/safar-logo.png"
                alt="Safar — Never Miss Your Stop."
                className="footer-logo-img"
              />
            </span>
          </div>
          <p className="footer-tagline">{t.footer.tagline}</p>
          <p className="footer-roadmap">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>{t.footer.roadmapNote}</span>
          </p>
        </div>

        <div>
          <h2 className="footer-heading">{t.footer.linksTitle}</h2>
          <ul className="footer-links">
            <li>
              <Link to="/">{t.nav.home}</Link>
            </li>
            <li>
              <Link to="/search">{t.nav.search}</Link>
            </li>
            <li>
              <Link to="/journey">{t.nav.journey}</Link>
            </li>
            <li>
              <Link to="/map">{t.nav.map}</Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="footer-heading">{t.footer.trustTitle}</h2>
          <ul className="footer-links">
            <li>
              <Link to="/notifications">{t.nav.alerts}</Link>
            </li>
            <li>
              <Link to="/saved">{t.nav.saved}</Link>
            </li>
            <li>
              <Link to="/profile">{t.nav.profile}</Link>
            </li>
            <li>
              <Link to="/about">{t.nav.about}</Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <p>{t.footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
