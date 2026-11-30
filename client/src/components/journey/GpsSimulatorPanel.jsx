import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Radio,
  WifiOff,
} from 'lucide-react';
import './GpsSimulatorPanel.css';

export default function GpsSimulatorPanel({
  trackingMode,
  onSwitchMode,
  journeyStatus,
  simPlaying,
  setSimPlaying,
  simStepIndex,
  setSimStepIndex,
  simWaypoints,
  simAccuracyMeters,
  setSimAccuracyMeters,
  simSignalLost,
  setSimSignalLost,
  simIncludeOvershoot,
  setSimIncludeOvershoot,
  onStepForward,
  onStepBackward,
}) {
  const totalSteps = simWaypoints.length;

  return (
    <div className="sim-panel">
      <div className="sim-header">
        <div className="sim-title-wrap">
          <Radio size={18} aria-hidden="true" />
          <h2 className="sim-title">GPS Source &amp; Testing Mode</h2>
        </div>
        <span className="badge badge-demo">DEV TOOL</span>
      </div>

      <div className="sim-mode-switch" role="group" aria-label="Select GPS source">
        <button
          type="button"
          className={`sim-mode-btn ${trackingMode === 'real' ? 'is-active' : ''}`}
          onClick={() => onSwitchMode('real')}
        >
          Real Device GPS
        </button>
        <button
          type="button"
          className={`sim-mode-btn ${
            trackingMode === 'simulated' ? 'is-active is-sim' : ''
          }`}
          onClick={() => onSwitchMode('simulated')}
        >
          Simulated GPS (Test Mode)
        </button>
      </div>

      {trackingMode === 'real' ? (
        <p className="sim-note">
          Using live hardware/browser GPS via the Geolocation API. Switch to{' '}
          <strong>Simulated GPS</strong> to test all 5 alert thresholds and
          passed-stop detection on your desk.
        </p>
      ) : (
        <div className="sim-controls-box">
          <p className="sim-warning">
            <strong>SIMULATED GPS ACTIVE:</strong> Coordinates below are
            generated for testing and do not reflect your real physical location.
          </p>

          {journeyStatus !== 'tracking' && (
            <p className="sim-hint">
              Press <strong>Start Journey</strong> above to feed simulated GPS
              updates into the alert engine.
            </p>
          )}

          <div className="sim-transport-row">
            <button
              type="button"
              className="btn btn-outline sim-btn-sm"
              onClick={onStepBackward}
              disabled={journeyStatus !== 'tracking' || simStepIndex <= 0}
              aria-label="Step simulator backward"
            >
              <SkipBack size={17} />
              <span>Prev</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary sim-btn-play"
              onClick={() => setSimPlaying((p) => !p)}
              disabled={journeyStatus !== 'tracking' || totalSteps === 0}
            >
              {simPlaying ? <Pause size={17} /> : <Play size={17} />}
              <span>{simPlaying ? 'Pause Sim' : 'Auto-Move Bus'}</span>
            </button>

            <button
              type="button"
              className="btn btn-outline sim-btn-sm"
              onClick={onStepForward}
              disabled={
                journeyStatus !== 'tracking' || simStepIndex >= totalSteps - 1
              }
              aria-label="Step simulator forward"
            >
              <span>Next</span>
              <SkipForward size={17} />
            </button>
          </div>

          <div className="sim-slider-row">
            <label htmlFor="sim-step-slider" className="sim-label">
              Simulated Position: Step {Math.min(simStepIndex + 1, totalSteps)}{' '}
              of {totalSteps}
            </label>
            <input
              id="sim-step-slider"
              type="range"
              min={0}
              max={Math.max(0, totalSteps - 1)}
              value={simStepIndex}
              disabled={journeyStatus !== 'tracking' || totalSteps === 0}
              onChange={(e) => {
                setSimSignalLost(false);
                setSimStepIndex(Number(e.target.value));
              }}
              className="sim-range"
            />
          </div>

          <div className="sim-toggles-row">
            <div className="sim-field">
              <label htmlFor="sim-accuracy-select" className="sim-label">
                Simulated GPS Accuracy
              </label>
              <select
                id="sim-accuracy-select"
                className="sim-select"
                value={simAccuracyMeters}
                onChange={(e) => setSimAccuracyMeters(Number(e.target.value))}
              >
                <option value={15}>15 m (Good GPS)</option>
                <option value={125}>125 m (Moderate — blocks arrival)</option>
                <option value={320}>320 m (Poor — blocks all alerts)</option>
              </select>
            </div>

            <button
              type="button"
              className={`btn ${
                simSignalLost ? 'btn-secondary' : 'btn-outline'
              } sim-loss-btn`}
              onClick={() => setSimSignalLost((prev) => !prev)}
              disabled={journeyStatus !== 'tracking'}
            >
              <WifiOff size={17} aria-hidden="true" />
              <span>
                {simSignalLost ? 'Restore GPS Signal' : 'Simulate Signal Loss'}
              </span>
            </button>
          </div>

          <label className="setting-toggle">
            <input
              type="checkbox"
              checked={simIncludeOvershoot}
              onChange={(e) => setSimIncludeOvershoot(e.target.checked)}
            />
            <span>Include Overshoot Past Stop (Test Passed-Stop Warning)</span>
          </label>
        </div>
      )}
    </div>
  );
}
