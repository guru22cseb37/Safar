import { BellRing, Trash2, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AlertSettingsPanel from '../components/journey/AlertSettingsPanel';
import NotificationChannelsPanel from '../components/journey/NotificationChannelsPanel';
import './NotificationsPage.css';

export default function NotificationsPage() {
  const {
    language,
    alertConfig,
    updateAlertConfig,
    resetAlertConfig,
    alertHistoryLog,
    clearAlertHistory,
    notificationChannels,
    updateNotificationChannels,
    notificationPermission,
    askNotificationPermission,
  } = useApp();

  return (
    <section className="notifications-page">
      <div className="container notifications-grid">
        <div className="notifications-col">
          <div className="notif-header">
            <h1 className="notif-title">Alerts &amp; Notification Settings</h1>
            <p className="notif-subtitle">
              Enable or disable sound, vibration, voice announcements, and
              browser notifications, and customize your alert distances.
            </p>
          </div>

          <NotificationChannelsPanel
            channels={notificationChannels}
            onUpdateChannels={updateNotificationChannels}
            notificationPermission={notificationPermission}
            onRequestPermission={askNotificationPermission}
            language={language}
          />

          <AlertSettingsPanel
            alertConfig={alertConfig}
            onUpdateConfig={updateAlertConfig}
            onResetConfig={resetAlertConfig}
          />

          <div className="notif-info-box">
            <Info size={18} aria-hidden="true" />
            <p>
              <strong>Browser Limitations &amp; No Phone Calls:</strong> Safar
              never makes automated phone calls. Browser audio, speech, and
              notifications work reliably while the app is open, and may be
              paused by mobile operating systems if the browser is closed or
              killed.
            </p>
          </div>
        </div>

        <div className="notifications-col">
          <div className="notif-history-card">
            <div className="notif-history-top">
              <div className="notif-history-title-wrap">
                <BellRing size={18} aria-hidden="true" />
                <h2 className="notif-history-title">Alert History Log</h2>
              </div>
              {alertHistoryLog.length > 0 && (
                <button
                  type="button"
                  className="notif-clear-btn"
                  onClick={clearAlertHistory}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Clear Log</span>
                </button>
              )}
            </div>

            {alertHistoryLog.length === 0 ? (
              <p className="notif-empty">
                No destination alerts have been triggered yet. Start a journey
                (or test with the GPS Simulator) on the Journey page to see
                triggered alerts recorded here.
              </p>
            ) : (
              <ul className="notif-history-list">
                {alertHistoryLog.map((entry) => (
                  <li
                    key={entry.entryId || `${entry.id}-${entry.timestamp}`}
                    className={`notif-history-item tone-${entry.visualState}`}
                  >
                    <div className="notif-item-meta">
                      <strong>{entry.headline}</strong>
                      <span>
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="notif-item-dest">
                      Destination: {entry.destinationName}
                    </p>
                    <p className="notif-item-msg">{entry.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
