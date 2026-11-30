import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  MapPin,
  Search,
  Map as MapIcon,
  Bus,
  Satellite,
  AlertTriangle,
  BatteryCharging,
  Info,
  CheckCircle2,
  BellRing,
  Volume2,
  VolumeX,
  Vibrate,
  MessageSquareText,
  Wrench,
  AlarmClock,
  Share2,
  UserCheck,
  ArrowLeftRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useJourneyTracker } from '../hooks/useJourneyTracker';
import TransitMap from '../components/map/TransitMap';
import GpsSimulatorPanel from '../components/journey/GpsSimulatorPanel';
import AlertSettingsPanel from '../components/journey/AlertSettingsPanel';
import ConductorCardModal from '../components/journey/ConductorCardModal';
import StopTipsPanel from '../components/journey/StopTipsPanel';
import CrowdBusPanel from '../components/journey/CrowdBusPanel';
import SafetyLandmarksPanel from '../components/journey/SafetyLandmarksPanel';
import NearbySpotsPanel from '../components/journey/NearbySpotsPanel';
import BlindAccessibilityBar from '../components/journey/BlindAccessibilityBar';
import { formatDistanceLabel } from '../utils/geoUtils';
import { getNearbyStops } from '../services/transitDataService';
import { fetchRoadRouteEstimate } from '../services/osrmService';
import {
  unlockAudio,
  playAlertChime,
  triggerAlertVibration,
  shareJourneyStatus,
} from '../services/alertOutputService';
import './JourneyPage.css';

const GPS_STATUS_META = {
  idle: { label: 'Ready to Start (Real GPS)', tone: 'blue' },
  acquiring: { label: 'Acquiring Device GPS...', tone: 'blue' },
  active: { label: 'Live GPS Tracking Active', tone: 'green' },
  simulated: { label: 'Simulated GPS Active (Test Mode)', tone: 'amber' },
  low_accuracy: { label: 'Low GPS Accuracy', tone: 'amber' },
  stale: { label: 'GPS Signal Delayed / Lost', tone: 'amber' },
  paused: { label: 'Journey Paused', tone: 'blue' },
  error: { label: 'GPS Unavailable', tone: 'red' },
};

const VISUAL_STATE_LABELS = {
  green: 'Tracking Active',
  blue: 'Destination Selected',
  yellow: 'Destination Approaching',
  orange: 'Prepare to Get Down',
  red: 'Destination Very Close',
};

export default function JourneyPage() {
  const {
    language,
    travelMode,
    switchTravelMode,
    t,
    allStops,
    stopsById,
    selectedOrigin,
    selectedDestination,
    selectedRoute,
    swapOriginAndDestination,
    locationState,
    alertConfig,
    updateAlertConfig,
    resetAlertConfig,
    recordAlertEvents,
    notificationChannels,
    updateNotificationChannels,
  } = useApp();

  const [showDevTools, setShowDevTools] = useState(false);
  const [conductorOpen, setConductorOpen] = useState(false);
  const [shareFeedback, setShareFeedback] = useState(null);
  const [alarmDismissedAlertId, setAlarmDismissedAlertId] = useState(null);
  const [selectedBusType, setSelectedBusType] = useState('ordinary');
  const [roadEstimate, setRoadEstimate] = useState(null);

  const tracker = useJourneyTracker({
    destination: selectedDestination,
    origin: selectedOrigin,
    route: selectedRoute,
    stopsById,
    initialCoords: locationState.coords,
    alertConfig,
    onAlertsTriggered: recordAlertEvents,
  });

  const visibleStopsForMap = useMemo(() => {
    if (!selectedDestination) return [];
    const ref = tracker.currentCoords || selectedDestination;
    return getNearbyStops(allStops, ref.lat, ref.lng, 25);
  }, [allStops, tracker.currentCoords, selectedDestination]);

  const activeAlert = tracker.alertEngineState.activeAlert;

  // Repeating Wake-Up Alarm loop for overnight / highway deep-sleep mode
  const shouldRingWakeUpAlarm = Boolean(
    notificationChannels.wakeUpAlarmEnabled &&
      tracker.journeyStatus === 'tracking' &&
      activeAlert &&
      (activeAlert.visualState === 'red' ||
        activeAlert.isArrival ||
        activeAlert.isPassedWarning) &&
      alarmDismissedAlertId !== activeAlert.id
  );

  useEffect(() => {
    if (!shouldRingWakeUpAlarm) return undefined;

    const timer = window.setInterval(() => {
      if (notificationChannels.soundEnabled) {
        playAlertChime(activeAlert);
      }
      if (notificationChannels.vibrationEnabled) {
        triggerAlertVibration(activeAlert);
      }
    }, 3500);

    return () => window.clearInterval(timer);
  }, [
    shouldRingWakeUpAlarm,
    activeAlert,
    notificationChannels.soundEnabled,
    notificationChannels.vibrationEnabled,
  ]);

  // Fetch live OSRM road distance & bus-adjusted ETA
  useEffect(() => {
    const refPoint = tracker.currentCoords || selectedOrigin;
    if (!refPoint || !selectedDestination) {
      setRoadEstimate(null);
      return undefined;
    }

    let cancelled = false;
    fetchRoadRouteEstimate({
      fromLat: refPoint.lat,
      fromLng: refPoint.lng,
      toLat: selectedDestination.lat,
      toLng: selectedDestination.lng,
      liveSpeedKmh: tracker.liveSpeedKmh,
    }).then((estimate) => {
      if (!cancelled) setRoadEstimate(estimate);
    });

    return () => {
      cancelled = true;
    };
  }, [
    tracker.currentCoords?.lat,
    tracker.currentCoords?.lng,
    tracker.liveSpeedKmh,
    selectedOrigin?.lat,
    selectedOrigin?.lng,
    selectedDestination?.lat,
    selectedDestination?.lng,
  ]);

  const handleStartJourney = async () => {
    await unlockAudio();
    setAlarmDismissedAlertId(null);
    tracker.startJourney();
  };

  const handleResumeJourney = async () => {
    await unlockAudio();
    tracker.resumeJourney();
  };

  const handleShareStatus = async () => {
    if (!selectedDestination) return;
    const dist = tracker.distanceInfo.routeAwareKm;
    const distText = dist !== null ? formatDistanceLabel(dist) : null;
    const result = await shareJourneyStatus({
      destinationName: selectedDestination.name,
      distanceLabel: distText,
      etaLabel: tracker.liveEtaLabel,
    });
    setShareFeedback(result);
  };

  const toggleChannel = (key) => {
    updateNotificationChannels((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  if (!selectedDestination) {
    return (
      <section className="journey-page">
        <div className="container">
          <div className="journey-empty-card">
            <MapPin size={32} className="journey-empty-icon" aria-hidden="true" />
            <h1 className="journey-empty-title">No Destination Selected</h1>
            <p className="journey-empty-text">
              Before starting live GPS tracking, choose your destination bus
              stop, landmark, or map pin.
            </p>
            <div className="journey-empty-actions">
              <Link to="/search" className="btn btn-primary">
                <Search size={18} aria-hidden="true" />
                <span>Search Destinations</span>
              </Link>
              <Link to="/map" className="btn btn-outline">
                <MapIcon size={18} aria-hidden="true" />
                <span>Pick on Map</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const statusMeta = GPS_STATUS_META[tracker.gpsStatus] || GPS_STATUS_META.idle;
  const remainingKm = tracker.distanceInfo.routeAwareKm;
  const straightKm = tracker.distanceInfo.straightLineKm;
  const visualState = tracker.screenVisualState;
  const nextAlert = tracker.nextAlertThreshold;

  return (
    <section className="journey-page">
      <div className="container journey-stack">
        {activeAlert && (
          <div
            className={`active-alert-banner state-${activeAlert.visualState}`}
            role="alert"
            aria-live="assertive"
          >
            <div className="active-alert-content">
              <div className="active-alert-header">
                <BellRing size={24} aria-hidden="true" />
                <span className="active-alert-headline">
                  {activeAlert.headline}
                </span>
              </div>
              <p className="active-alert-message">{activeAlert.message}</p>
            </div>

            <div className="active-alert-actions">
              {shouldRingWakeUpAlarm && (
                <button
                  type="button"
                  className="btn confirm-arrival-btn"
                  onClick={() => setAlarmDismissedAlertId(activeAlert.id)}
                >
                  <AlarmClock size={19} aria-hidden="true" />
                  <span>I&apos;m Awake — Silence Alarm</span>
                </button>
              )}

              {(activeAlert.isArrival ||
                activeAlert.visualState === 'red' ||
                activeAlert.isPassedWarning) &&
                tracker.journeyStatus !== 'ended' && (
                  <button
                    type="button"
                    className="btn confirm-arrival-btn"
                    onClick={tracker.confirmArrival}
                  >
                    <CheckCircle2 size={19} aria-hidden="true" />
                    <span>Confirm Arrival &amp; Stop Tracking</span>
                  </button>
                )}
            </div>
          </div>
        )}

        <div className={`journey-hero-card tone-${visualState}`}>
          <div className="journey-hero-top">
            <span className={`gps-pill tone-${statusMeta.tone}`}>
              <Satellite size={15} aria-hidden="true" />
              <span>{statusMeta.label}</span>
            </span>

            <span className={`gps-pill tone-${visualState}`}>
              {tracker.arrivalConfirmed
                ? 'Arrival Confirmed'
                : VISUAL_STATE_LABELS[visualState]}
            </span>

            {tracker.wakeLockActive && (
              <span className="gps-pill tone-green">Screen Kept Awake</span>
            )}

            {tracker.isStationary && tracker.journeyStatus === 'tracking' && (
              <span className="gps-pill tone-neutral">
                Stationary (Bus stopped / traffic)
              </span>
            )}
          </div>

          <div className="journey-hero-main">
            <div>
              <p className="journey-dest-eyebrow">
                Destination ({selectedDestination.dataSource || 'Verified'})
              </p>
              <h1 className="journey-dest-title">{selectedDestination.name}</h1>
              <p className="journey-dest-sub">
                {selectedDestination.area}, {selectedDestination.city}
                {selectedRoute
                  ? ` • Route ${selectedRoute.routeNumber} (${selectedRoute.direction})`
                  : ' • Direct GPS coordinate tracking'}
              </p>
            </div>

            <BlindAccessibilityBar
              destinationName={selectedDestination.name}
              currentArea={selectedDestination.area}
              remainingKm={roadEstimate?.roadKm ?? remainingKm}
              language={language}
            />

            <div className="journey-distance-box">
              <span className="distance-caption">
                {selectedRoute ? 'Route Distance Left' : 'Distance Remaining'}
              </span>
              <strong className="distance-value">
                {remainingKm !== null ? formatDistanceLabel(remainingKm) : '--'}
              </strong>
              {selectedRoute &&
                straightKm !== null &&
                remainingKm !== null &&
                Math.abs(remainingKm - straightKm) > 0.2 && (
                  <span className="distance-sub">
                    Straight-line: {formatDistanceLabel(straightKm)}
                  </span>
                )}
              {roadEstimate && (
                <span className="distance-sub">
                  Road: {formatDistanceLabel(roadEstimate.roadKm)} ·{' '}
                  {roadEstimate.etaLabel}
                </span>
              )}
              <span className="distance-sub">
                Next Alert:{' '}
                {nextAlert
                  ? formatDistanceLabel(nextAlert.distanceKm)
                  : 'All triggered'}
              </span>
            </div>
          </div>

          {/* City Bus vs Overnight Highway Mode Switcher */}
          <div className="travel-mode-row" role="group" aria-label="Select travel alert mode">
            <button
              type="button"
              className={`travel-mode-btn ${
                travelMode === 'city' ? 'is-active' : ''
              }`}
              onClick={() => switchTravelMode('city')}
            >
              City Bus Mode (5 km → 500 m)
            </button>
            <button
              type="button"
              className={`travel-mode-btn ${
                travelMode === 'highway' ? 'is-active' : ''
              }`}
              onClick={() => switchTravelMode('highway')}
            >
              Overnight Highway Mode (15 km → 2 km)
            </button>
          </div>

          {/* Quick Channels + Conductor Card + Family Share */}
          <div className="quick-channel-bar" aria-label="Quick alert and passenger tools">
            <button
              type="button"
              className={`quick-channel-pill ${
                notificationChannels.soundEnabled ? 'is-on' : ''
              }`}
              onClick={() => toggleChannel('soundEnabled')}
              aria-pressed={notificationChannels.soundEnabled}
            >
              {notificationChannels.soundEnabled ? (
                <Volume2 size={16} aria-hidden="true" />
              ) : (
                <VolumeX size={16} aria-hidden="true" />
              )}
              <span>Sound {notificationChannels.soundEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              className={`quick-channel-pill ${
                notificationChannels.vibrationEnabled ? 'is-on' : ''
              }`}
              onClick={() => toggleChannel('vibrationEnabled')}
              aria-pressed={notificationChannels.vibrationEnabled}
            >
              <Vibrate size={16} aria-hidden="true" />
              <span>
                Vibrate {notificationChannels.vibrationEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              className={`quick-channel-pill ${
                notificationChannels.voiceEnabled ? 'is-on' : ''
              }`}
              onClick={() => toggleChannel('voiceEnabled')}
              aria-pressed={notificationChannels.voiceEnabled}
            >
              <MessageSquareText size={16} aria-hidden="true" />
              <span>Voice {notificationChannels.voiceEnabled ? 'On' : 'Off'}</span>
            </button>

            <button
              type="button"
              className={`quick-channel-pill ${
                notificationChannels.wakeUpAlarmEnabled ? 'is-on' : ''
              }`}
              onClick={() => toggleChannel('wakeUpAlarmEnabled')}
              aria-pressed={Boolean(notificationChannels.wakeUpAlarmEnabled)}
            >
              <AlarmClock size={16} aria-hidden="true" />
              <span>
                Wake Alarm {notificationChannels.wakeUpAlarmEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              className="quick-channel-pill is-tool"
              onClick={() => setConductorOpen(true)}
            >
              <UserCheck size={16} aria-hidden="true" />
              <span>Show Conductor</span>
            </button>

            <button
              type="button"
              className="quick-channel-pill is-tool"
              onClick={handleShareStatus}
            >
              <Share2 size={16} aria-hidden="true" />
              <span>Share ETA</span>
            </button>

            {selectedOrigin && !selectedOrigin.isGps && (
              <button
                type="button"
                className="quick-channel-pill is-tool"
                onClick={swapOriginAndDestination}
                title="Swap starting stop and destination for return trip"
              >
                <ArrowLeftRight size={16} aria-hidden="true" />
                <span>Return Trip</span>
              </button>
            )}
          </div>

          {shareFeedback && (
            <div className="journey-share-note" role="status">
              <span>
                {shareFeedback.method === 'clipboard'
                  ? 'Copied trip status to clipboard! '
                  : shareFeedback.method === 'native-share'
                    ? 'Shared trip status! '
                    : 'Share ready: '}
              </span>
              <a
                href={shareFeedback.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Send via WhatsApp
              </a>
            </div>
          )}

          <div className="journey-progress-wrap">
            <div className="journey-progress-labels">
              <span>Journey Progress</span>
              <span>{tracker.progressPercent}%</span>
            </div>
            <div
              className="journey-progress-track"
              role="progressbar"
              aria-valuenow={tracker.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="journey-progress-fill"
                style={{ width: `${tracker.progressPercent}%` }}
              />
            </div>
          </div>

          <div className="journey-controls">
            {(tracker.journeyStatus === 'idle' ||
              tracker.journeyStatus === 'ended') && (
              <button
                type="button"
                className="btn btn-primary journey-btn-lg"
                onClick={handleStartJourney}
              >
                <Play size={20} aria-hidden="true" />
                <span>
                  {tracker.journeyStatus === 'ended'
                    ? 'Start Again'
                    : 'Start Journey'}
                </span>
              </button>
            )}

            {tracker.journeyStatus === 'tracking' && (
              <>
                <button
                  type="button"
                  className="btn btn-outline journey-btn-lg"
                  onClick={tracker.pauseJourney}
                >
                  <Pause size={20} aria-hidden="true" />
                  <span>Pause Journey</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary journey-btn-lg"
                  onClick={tracker.endJourney}
                >
                  <Square size={18} aria-hidden="true" />
                  <span>End Journey</span>
                </button>
              </>
            )}

            {tracker.journeyStatus === 'paused' && (
              <>
                <button
                  type="button"
                  className="btn btn-primary journey-btn-lg"
                  onClick={handleResumeJourney}
                >
                  <Play size={20} aria-hidden="true" />
                  <span>Resume Journey</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary journey-btn-lg"
                  onClick={tracker.endJourney}
                >
                  <Square size={18} aria-hidden="true" />
                  <span>End Journey</span>
                </button>
              </>
            )}

            {tracker.journeyStatus !== 'idle' && (
              <button
                type="button"
                className="btn btn-outline journey-btn-lg"
                onClick={tracker.resetJourney}
              >
                <RotateCcw size={18} aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {tracker.gpsErrorKey && (
          <div className="journey-banner is-error" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <strong>GPS Error:</strong>{' '}
              {t.locationStatus[tracker.gpsErrorKey]}
            </div>
          </div>
        )}

        {tracker.gpsStatus === 'low_accuracy' && tracker.currentCoords && (
          <div className="journey-banner is-warn" role="status">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <strong>
                Low GPS Accuracy (±{tracker.currentCoords.accuracyMeters} m):
              </strong>{' '}
              Alert evaluation is paused for unreliable readings exceeding{' '}
              {tracker.accuracyThresholdMeters} m so Safar never triggers false
              arrivals.
            </div>
          </div>
        )}

        {tracker.gpsStatus === 'stale' && (
          <div className="journey-banner is-warn" role="status">
            <AlertTriangle size={20} aria-hidden="true" />
            <div>
              <strong>No recent GPS update:</strong> Signal may be blocked
              inside the bus or paused by the browser. Move near a window if
              needed.
            </div>
          </div>
        )}

        {tracker.wasBackgrounded && (
          <div className="journey-banner is-info" role="status">
            <Info size={20} aria-hidden="true" />
            <span>
              Welcome back! Normal browsers may pause GPS while minimized or when
              the phone screen is locked. Keep this screen open during the last
              few kilometres.
            </span>
            <button
              type="button"
              className="banner-dismiss-btn"
              onClick={tracker.dismissBackgroundNotice}
            >
              Dismiss
            </button>
          </div>
        )}

        {tracker.journeyStatus === 'ended' && (
          <div className="journey-banner is-success" role="status">
            <CheckCircle2 size={20} aria-hidden="true" />
            <span>
              {tracker.arrivalConfirmed
                ? 'Arrival confirmed! GPS tracking has been stopped safely.'
                : 'Journey ended and GPS tracking stopped to save battery.'}
            </span>
          </div>
        )}

        <div className="journey-grid">
          <div className="journey-map-col">
            <div className="journey-card">
              <div className="journey-card-header">
                <h2 className="journey-card-title">Live Position Map</h2>
                <span className="journey-phase-note">
                  OpenStreetMap • Local GPS Monitoring
                </span>
              </div>

              <TransitMap
                stops={visibleStopsForMap}
                userCoords={tracker.currentCoords}
                selectedOrigin={selectedOrigin}
                selectedDestination={selectedDestination}
                routeStops={tracker.distanceInfo.remainingStops}
                height="400px"
              />
            </div>

            {tracker.distanceInfo.remainingStops.length > 0 && (
              <div className="journey-card">
                <h2 className="journey-card-title">
                  <Bus size={18} aria-hidden="true" />
                  <span>
                    Upcoming Stops (Route {selectedRoute?.routeNumber})
                  </span>
                </h2>
                <ol className="journey-stops-list">
                  {tracker.distanceInfo.remainingStops.map((stop, idx) => (
                    <li
                      key={stop.id}
                      className={
                        stop.id === selectedDestination.id ? 'is-dest' : ''
                      }
                    >
                      <span className="j-stop-badge">{idx + 1}</span>
                      <span>{stop.name}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <StopTipsPanel stop={selectedDestination} />

            <CrowdBusPanel
              destination={selectedDestination}
              selectedRoute={selectedRoute}
              currentCoords={tracker.currentCoords}
              onBusTypeChange={setSelectedBusType}
            />

            <SafetyLandmarksPanel
              destination={selectedDestination}
              currentCoords={tracker.currentCoords}
              remainingKm={roadEstimate?.roadKm ?? remainingKm}
              busType={selectedBusType}
            />

            <NearbySpotsPanel
              lat={selectedDestination?.lat ?? tracker.currentCoords?.lat}
              lng={selectedDestination?.lng ?? tracker.currentCoords?.lng}
              locationLabel={selectedDestination?.name || 'your current location'}
            />

            <div className="journey-card">
              <h2 className="journey-card-title">
                <BellRing size={18} aria-hidden="true" />
                <span>Triggered Alerts This Journey</span>
              </h2>
              {tracker.alertEngineState.alertHistory.length === 0 ? (
                <p className="journey-empty-log">
                  No alerts triggered yet. Alerts require{' '}
                  {alertConfig.consecutiveReadingsRequired} consecutive valid
                  GPS readings inside each threshold.
                </p>
              ) : (
                <ul className="journey-alert-log">
                  {tracker.alertEngineState.alertHistory.map((item) => (
                    <li
                      key={item.id}
                      className={`journey-log-item tone-${item.visualState}`}
                    >
                      <div className="log-item-top">
                        <strong>{item.headline}</strong>
                        <span>
                          {new Date(item.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <p>{item.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="journey-side-col">
            <div className="journey-card">
              <h2 className="journey-card-title">GPS Telemetry &amp; Battery</h2>
              <dl className="telemetry-list">
                <div className="telemetry-row">
                  <dt>Current Location</dt>
                  <dd>
                    {tracker.currentCoords
                      ? `${tracker.currentCoords.lat.toFixed(4)}, ${tracker.currentCoords.lng.toFixed(4)}`
                      : 'Waiting for reading...'}
                  </dd>
                </div>
                <div className="telemetry-row">
                  <dt>GPS Accuracy</dt>
                  <dd>
                    {tracker.currentCoords
                      ? `±${tracker.currentCoords.accuracyMeters} m (${tracker.accuracyQuality})`
                      : '--'}
                  </dd>
                </div>
                <div className="telemetry-row">
                  <dt>Live Speed &amp; ETA</dt>
                  <dd>
                    {tracker.liveSpeedKmh && tracker.liveEtaLabel
                      ? `${tracker.liveEtaLabel} (${Math.round(tracker.liveSpeedKmh)} km/h)`
                      : tracker.journeyStatus === 'tracking'
                        ? 'Calculating from live movement...'
                        : 'Starts when moving'}
                  </dd>
                </div>
                <div className="telemetry-row">
                  <dt>Next Alert Distance</dt>
                  <dd>
                    {nextAlert
                      ? `${nextAlert.label}`
                      : 'All enabled alerts triggered'}
                  </dd>
                </div>
              </dl>

              <div className="gps-settings-grid">
                <label className="setting-toggle">
                  <input
                    type="checkbox"
                    checked={tracker.batterySaver}
                    onChange={(e) => tracker.setBatterySaver(e.target.checked)}
                  />
                  <BatteryCharging size={18} aria-hidden="true" />
                  <span>Battery Saver GPS (longer update interval)</span>
                </label>

                <div className="setting-select-row">
                  <label htmlFor="accuracy-threshold-select">
                    Accuracy Threshold
                  </label>
                  <select
                    id="accuracy-threshold-select"
                    value={tracker.accuracyThresholdMeters}
                    onChange={(e) =>
                      tracker.setAccuracyThresholdMeters(Number(e.target.value))
                    }
                  >
                    <option value={50}>Strict (50 m)</option>
                    <option value={150}>Balanced (150 m)</option>
                    <option value={300}>Relaxed (300 m)</option>
                  </select>
                </div>
              </div>
            </div>

            <AlertSettingsPanel
              alertConfig={alertConfig}
              onUpdateConfig={updateAlertConfig}
              onResetConfig={resetAlertConfig}
              compact
            />

            <div className="journey-card">
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%' }}
                onClick={() => setShowDevTools((v) => !v)}
              >
                <Wrench size={17} aria-hidden="true" />
                <span>
                  {showDevTools
                    ? 'Hide Developer GPS Simulator'
                    : 'Developer GPS Test Mode (Simulate Bus)'}
                </span>
              </button>
            </div>

            {showDevTools && (
              <GpsSimulatorPanel
                trackingMode={tracker.trackingMode}
                onSwitchMode={tracker.switchTrackingMode}
                journeyStatus={tracker.journeyStatus}
                simPlaying={tracker.simPlaying}
                setSimPlaying={tracker.setSimPlaying}
                simStepIndex={tracker.simStepIndex}
                setSimStepIndex={tracker.setSimStepIndex}
                simWaypoints={tracker.simWaypoints}
                simAccuracyMeters={tracker.simAccuracyMeters}
                setSimAccuracyMeters={tracker.setSimAccuracyMeters}
                simSignalLost={tracker.simSignalLost}
                setSimSignalLost={tracker.setSimSignalLost}
                simIncludeOvershoot={tracker.simIncludeOvershoot}
                setSimIncludeOvershoot={tracker.setSimIncludeOvershoot}
                onStepForward={tracker.stepSimulatorForward}
                onStepBackward={tracker.stepSimulatorBackward}
              />
            )}

            <div className="browser-gps-disclosure">
              <strong>Browser Tracking Limitation:</strong> Web browsers may
              throttle or pause Geolocation updates if you manually lock the
              screen or switch apps. Safar uses Screen Wake Lock when supported
              to help keep tracking active.
            </div>
          </div>
        </div>
      </div>

      <ConductorCardModal
        isOpen={conductorOpen}
        onClose={() => setConductorOpen(false)}
        destination={selectedDestination}
        defaultLanguage={language}
      />
    </section>
  );
}
