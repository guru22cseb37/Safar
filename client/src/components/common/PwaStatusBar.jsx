import { useState, useEffect } from 'react';
import { WifiOff, Download, X } from 'lucide-react';
import { isRunningStandalonePwa } from '../../services/pwaService';
import './PwaStatusBar.css';

export default function PwaStatusBar() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installEvent, setInstallEvent] = useState(null);
  const [installDismissed, setInstallDismissed] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt
      );
    };
  }, []);

  const handleInstallClick = async () => {
    if (!installEvent) return;
    installEvent.prompt();
    try {
      await installEvent.userChoice;
    } finally {
      setInstallEvent(null);
    }
  };

  const showInstallBanner =
    Boolean(installEvent) && !installDismissed && !isRunningStandalonePwa();

  if (isOnline && !showInstallBanner) {
    return null;
  }

  return (
    <div className="pwa-bars-wrap">
      {!isOnline && (
        <div className="pwa-offline-bar" role="status" aria-live="polite">
          <div className="container pwa-bar-inner">
            <WifiOff size={18} aria-hidden="true" />
            <span>
              <strong>Offline Mode:</strong> Cached Chennai bus stops, saved
              places, GPS tracking, and stop alerts continue working locally.
              Map tiles require internet.
            </span>
          </div>
        </div>
      )}

      {showInstallBanner && (
        <div className="pwa-install-bar" role="region" aria-label="Install Safar app">
          <div className="container pwa-bar-inner">
            <span className="pwa-install-text">
              Install <strong>Safar</strong> on your home screen for quick
              one-tap access during bus travel.
            </span>
            <div className="pwa-install-actions">
              <button
                type="button"
                className="pwa-install-btn"
                onClick={handleInstallClick}
              >
                <Download size={16} aria-hidden="true" />
                <span>Install App</span>
              </button>
              <button
                type="button"
                className="pwa-dismiss-btn"
                onClick={() => setInstallDismissed(true)}
                aria-label="Dismiss install prompt"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
