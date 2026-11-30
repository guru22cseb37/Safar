import { useState } from 'react';
import {
  Volume2,
  Vibrate,
  MessageSquareText,
  Bell,
  PlayCircle,
  CheckCircle2,
  AlertTriangle,
  AlarmClock,
} from 'lucide-react';
import {
  SUPPORTED_LANGUAGES,
  unlockAudio,
  dispatchAlertOutputs,
  isVibrationSupported,
  isSpeechSupported,
} from '../../services/alertOutputService';
import './NotificationChannelsPanel.css';

export default function NotificationChannelsPanel({
  channels,
  onUpdateChannels,
  notificationPermission,
  onRequestPermission,
  language,
}) {
  const [testStatus, setTestStatus] = useState(null);

  const toggleChannel = (key) => {
    onUpdateChannels((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleTestAlert = async () => {
    await unlockAudio();
    const sampleAlert = {
      id: 'alert-1km',
      headline: 'TEST ALERT — PREPARE TO GET DOWN',
      message:
        'Your destination is nearby (1.0 km away). Please prepare to get down.',
      visualState: 'orange',
      isArrival: false,
      isPassedWarning: false,
    };
    const results = dispatchAlertOutputs({
      alert: sampleAlert,
      destinationName: 'Koyambedu Bus Terminus',
      language,
      channels,
    });
    setTestStatus(results);
  };

  const permissionBadge = {
    granted: { text: 'Allowed', tone: 'green' },
    default: { text: 'Not Requested', tone: 'blue' },
    denied: { text: 'Blocked in Browser', tone: 'red' },
    unsupported: { text: 'Not Supported', tone: 'neutral' },
  }[notificationPermission] || { text: 'Unknown', tone: 'neutral' };

  return (
    <div className="channels-panel">
      <div className="channels-header">
        <h2 className="channels-title">Notification Channels</h2>
        <button
          type="button"
          className="btn btn-secondary channels-test-btn"
          onClick={handleTestAlert}
        >
          <PlayCircle size={18} aria-hidden="true" />
          <span>Test Alert</span>
        </button>
      </div>

      <div className="channels-list">
        <label className="channel-row">
          <div className="channel-info">
            <Volume2 size={19} className="channel-icon" aria-hidden="true" />
            <div>
              <span className="channel-name">Audible Alert Chime</span>
              <span className="channel-desc">
                Offline-safe synthesized transit chime on each alert
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={channels.soundEnabled}
            onChange={() => toggleChannel('soundEnabled')}
          />
        </label>

        <label className="channel-row">
          <div className="channel-info">
            <Vibrate size={19} className="channel-icon" aria-hidden="true" />
            <div>
              <span className="channel-name">Vibration</span>
              <span className="channel-desc">
                {isVibrationSupported()
                  ? 'Phone vibrates strongly for urgent & arrival alerts'
                  : 'Vibration API not supported on this device/browser'}
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={channels.vibrationEnabled}
            onChange={() => toggleChannel('vibrationEnabled')}
          />
        </label>

        <label className="channel-row">
          <div className="channel-info">
            <MessageSquareText
              size={19}
              className="channel-icon"
              aria-hidden="true"
            />
            <div>
              <span className="channel-name">
                Voice Announcement (
                {SUPPORTED_LANGUAGES.find((l) => l.code === language)
                  ?.nativeLabel || 'English'}
                )
              </span>
              <span className="channel-desc">
                {isSpeechSupported()
                  ? 'Spoken stop announcement using device Text-to-Speech'
                  : 'Web Speech API not supported in this browser'}
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={channels.voiceEnabled}
            onChange={() => toggleChannel('voiceEnabled')}
          />
        </label>

        <label className="channel-row">
          <div className="channel-info">
            <AlarmClock
              size={19}
              className="channel-icon"
              aria-hidden="true"
            />
            <div>
              <span className="channel-name">
                Overnight Deep-Sleep Wake-Up Alarm
              </span>
              <span className="channel-desc">
                Repeats chime &amp; vibration on urgent / arrival alerts until dismissed
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(channels.wakeUpAlarmEnabled)}
            onChange={() => toggleChannel('wakeUpAlarmEnabled')}
          />
        </label>

        <div className="channel-row channel-push-row">
          <label className="channel-push-toggle">
            <div className="channel-info">
              <Bell size={19} className="channel-icon" aria-hidden="true" />
              <div>
                <span className="channel-name">Browser Notifications</span>
                <span className="channel-desc">
                  System banner alerts while browser is active
                </span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={channels.browserNotificationsEnabled}
              onChange={() => toggleChannel('browserNotificationsEnabled')}
            />
          </label>

          <div className="channel-permission-bar">
            <span className={`perm-badge tone-${permissionBadge.tone}`}>
              Permission: {permissionBadge.text}
            </span>

            {notificationPermission === 'default' && (
              <button
                type="button"
                className="btn btn-outline perm-request-btn"
                onClick={onRequestPermission}
              >
                Enable Browser Notifications
              </button>
            )}
          </div>

          {notificationPermission === 'denied' && (
            <p className="perm-denied-note">
              <AlertTriangle size={15} aria-hidden="true" />
              <span>
                Notifications are blocked in your browser site settings. In-app
                banners, sound, vibration, and voice still work when the screen
                is open.
              </span>
            </p>
          )}
        </div>
      </div>

      {testStatus && (
        <div className="test-result-banner" role="status">
          <CheckCircle2 size={17} aria-hidden="true" />
          <span>
            Test triggered — Sound: {testStatus.sound ? 'On' : 'Muted/Unavailable'},
            Voice: {testStatus.voice ? 'Spoken' : 'Off/Unsupported'},
            Vibration: {testStatus.vibration ? 'Sent' : 'Off/Unsupported'},
            Notification: {testStatus.browserNotification ? 'Shown' : 'Skipped'}.
          </span>
        </div>
      )}
    </div>
  );
}
