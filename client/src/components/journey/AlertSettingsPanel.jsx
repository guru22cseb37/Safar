import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import './AlertSettingsPanel.css';

export default function AlertSettingsPanel({
  alertConfig,
  onUpdateConfig,
  onResetConfig,
  compact = false,
}) {
  const handleToggleThreshold = (id) => {
    onUpdateConfig((prev) => ({
      ...prev,
      thresholds: prev.thresholds.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      ),
    }));
  };

  const handleDistanceChange = (id, rawVal, isMetersUnit) => {
    const num = Number(rawVal);
    if (!Number.isFinite(num) || num <= 0) return;
    const distanceKm = isMetersUnit ? num / 1000 : num;

    onUpdateConfig((prev) => ({
      ...prev,
      thresholds: prev.thresholds.map((item) =>
        item.id === id ? { ...item, distanceKm } : item
      ),
    }));
  };

  const handleConsecutiveChange = (val) => {
    const num = Math.max(1, Math.min(5, Number(val) || 2));
    onUpdateConfig((prev) => ({
      ...prev,
      consecutiveReadingsRequired: num,
    }));
  };

  return (
    <div className="alert-settings-panel">
      <div className="alert-settings-header">
        <div className="alert-settings-title-wrap">
          <SlidersHorizontal size={18} aria-hidden="true" />
          <h2 className="alert-settings-title">Destination Alert Distances</h2>
        </div>
        <button
          type="button"
          className="alert-reset-btn"
          onClick={onResetConfig}
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Defaults</span>
        </button>
      </div>

      <div className="threshold-list">
        {alertConfig.thresholds.map((item) => {
          const isSmallUnit = item.distanceKm < 1;
          const displayVal = isSmallUnit
            ? Math.round(item.distanceKm * 1000)
            : Number(item.distanceKm.toFixed(2));
          const unitLabel = isSmallUnit ? 'm' : 'km';

          return (
            <div key={item.id} className="threshold-row">
              <label className="threshold-toggle">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={() => handleToggleThreshold(item.id)}
                />
                <span className={`threshold-dot tone-${item.visualState}`} />
                <span className="threshold-label">{item.label}</span>
              </label>

              <div className="threshold-input-wrap">
                <input
                  type="number"
                  min={isSmallUnit ? 50 : 0.5}
                  max={isSmallUnit ? 950 : 50}
                  step={isSmallUnit ? 50 : 0.5}
                  value={displayVal}
                  disabled={!item.enabled}
                  aria-label={`${item.label} distance in ${unitLabel}`}
                  onChange={(e) =>
                    handleDistanceChange(item.id, e.target.value, isSmallUnit)
                  }
                  className="threshold-num-input"
                />
                <span className="threshold-unit">{unitLabel}</span>
              </div>
            </div>
          );
        })}
      </div>

      {!compact && (
        <div className="alert-validation-row">
          <label htmlFor="consecutive-readings-select">
            Consecutive Valid GPS Readings Before Trigger
          </label>
          <select
            id="consecutive-readings-select"
            value={alertConfig.consecutiveReadingsRequired}
            onChange={(e) => handleConsecutiveChange(e.target.value)}
          >
            <option value={1}>1 reading (Fastest)</option>
            <option value={2}>2 readings (Recommended)</option>
            <option value={3}>3 readings (Strictest anti-jitter)</option>
          </select>
        </div>
      )}
    </div>
  );
}
