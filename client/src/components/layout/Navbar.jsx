import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Home,
  Search,
  Navigation,
  Map as MapIcon,
  Bell,
  Bookmark,
  User,
  Info,
  Menu,
  X,
  Globe,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SUPPORTED_LANGUAGES } from '../../services/alertOutputService';
import './Navbar.css';

export default function Navbar() {
  const { language, setLanguage, t } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home, end: true },
    { to: '/search', label: t.nav.search, icon: Search },
    { to: '/journey', label: t.nav.journey, icon: Navigation },
    { to: '/map', label: t.nav.map, icon: MapIcon },
    { to: '/notifications', label: t.nav.alerts, icon: Bell },
    { to: '/saved', label: t.nav.saved, icon: Bookmark },
    { to: '/profile', label: t.nav.profile, icon: User },
    { to: '/about', label: t.nav.about, icon: Info },
  ];

  const mobileTabs = [
    { to: '/', label: t.nav.home, icon: Home, end: true },
    { to: '/search', label: t.nav.search, icon: Search },
    { to: '/journey', label: t.nav.journey, icon: Navigation },
    { to: '/map', label: t.nav.map, icon: MapIcon },
    { to: '/profile', label: t.nav.profile, icon: User },
  ];

  return (
    <>
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link" onClick={() => setMobileMenuOpen(false)}>
            <span className="brand-logo-pill">
              <img
                src="/safar-logo.png"
                alt="Safar — Never Miss Your Stop."
                className="brand-logo-img"
              />
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `desktop-nav-link ${isActive ? 'is-active' : ''}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <label htmlFor="header-lang-select" className="sr-only">
              Select language
            </label>
            <div className="lang-select-wrap">
              <Globe size={16} aria-hidden="true" />
              <select
                id="header-lang-select"
                className="lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            className="mobile-drawer"
            aria-label="Mobile navigation menu"
          >
            <div className="container mobile-drawer-grid">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `mobile-drawer-link ${isActive ? 'is-active' : ''}`
                    }
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      <nav className="mobile-bottom-bar" aria-label="Quick mobile navigation">
        {mobileTabs.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `mobile-tab-link ${isActive ? 'is-active' : ''}`
              }
            >
              <Icon size={20} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
