import { useState } from 'react';
import {
  Database,
  Upload,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Globe2,
  Server,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  INDIA_CITIES,
  parseGtfsStopsCsv,
} from '../../services/transitDataService';
import './DataManagerPanel.css';

export default function DataManagerPanel() {
  const {
    cityDatasetState,
    backendStatus,
    adminImportedStops,
    importAdminStops,
    clearAdminStops,
  } = useApp();

  const [cityName, setCityName] = useState('Madurai');
  const [stateName, setStateName] = useState('Tamil Nadu');
  const [dataSource, setDataSource] = useState('Admin GTFS CSV Import');
  const [csvText, setCsvText] = useState('');
  const [importFeedback, setImportFeedback] = useState(null);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setCsvText(text);
      setImportFeedback(null);
    } catch {
      setImportFeedback({
        type: 'error',
        text: 'Could not read the selected file.',
      });
    }
  };

  const handleImportSubmit = (e) => {
    e.preventDefault();
    try {
      const parsed = parseGtfsStopsCsv(csvText, {
        city: cityName.trim() || 'Custom City',
        state: stateName.trim() || 'India',
        dataSource: dataSource.trim() || 'Admin GTFS CSV Import',
      });
      importAdminStops(parsed.stops);
      setImportFeedback({
        type: 'success',
        text: `Imported ${parsed.stops.length} stops for ${parsed.city} (${parsed.skipped} invalid rows skipped). They are now searchable in Safar.`,
      });
      setCsvText('');
    } catch (err) {
      setImportFeedback({
        type: 'error',
        text: err.message || 'Failed to parse GTFS CSV.',
      });
    }
  };

  return (
    <div className="data-mgr-stack">
      {/* Live Backend & Dataset Status */}
      <div className="data-card">
        <div className="data-card-header">
          <Database size={20} aria-hidden="true" />
          <h2>Live Transit Datasets &amp; Backend Status</h2>
        </div>

        <div className="dataset-status-box is-ready" style={{ marginBottom: '0.75rem' }}>
          <div className="dataset-top-row">
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
              <Server size={16} aria-hidden="true" />
              Backend API (`/api/v1`)
            </strong>
            <span
              className={`badge ${
                backendStatus.reachable ? 'badge-green' : 'badge-blue'
              }`}
            >
              {backendStatus.reachable ? 'ONLINE' : 'OFFLINE (LOCAL MODE)'}
            </span>
          </div>
          <p className="dataset-meta">
            {backendStatus.reachable && backendStatus.data
              ? `Database Mode: ${backendStatus.data.database} • Stops: ${backendStatus.data.loadedStops?.toLocaleString()} • Routes: ${backendStatus.data.loadedRoutes?.toLocaleString()}`
              : 'Running from offline-cached GTFS data. Core GPS & alerts require no backend.'}
          </p>
        </div>

        {cityDatasetState.status === 'ready' && cityDatasetState.metadata ? (
          <div className="dataset-status-box is-ready">
            <div className="dataset-top-row">
              <strong>Chennai MTC GTFS (Active)</strong>
              <span className="badge badge-green">VERIFIED GTFS</span>
            </div>
            <p className="dataset-meta">
              Stops: {cityDatasetState.metadata.stopCount.toLocaleString()} •
              Routes: {cityDatasetState.metadata.routeCount.toLocaleString()} •
              Quality: {cityDatasetState.metadata.dataQuality}
            </p>
            <p className="dataset-meta">
              Source: {cityDatasetState.metadata.dataSource} • Updated:{' '}
              {new Date(cityDatasetState.metadata.lastUpdated).toLocaleDateString()}
            </p>
          </div>
        ) : (
          <div className="dataset-status-box is-warn">
            <strong>Chennai GTFS Dataset Status:</strong>{' '}
            {cityDatasetState.status === 'loading'
              ? 'Loading...'
              : cityDatasetState.error || 'Unavailable'}
          </div>
        )}

        <div className="admin-stops-summary">
          <span>
            Custom Admin-Imported Stops:{' '}
            <strong>{adminImportedStops.length}</strong>
          </span>
          {adminImportedStops.length > 0 && (
            <button
              type="button"
              className="btn btn-outline admin-clear-btn"
              onClick={clearAdminStops}
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>Clear Imported Stops</span>
            </button>
          )}
        </div>
      </div>

      {/* India-Wide City Expansion Registry */}
      <div className="data-card">
        <div className="data-card-header">
          <Globe2 size={20} aria-hidden="true" />
          <h2>India-Wide City Coverage</h2>
        </div>
        <p className="data-card-desc">
          Chennai MTC GTFS is active for bus routes, and OpenStreetMap live
          search covers all Indian cities, towns, stations, and hospitals.
        </p>
        <div className="city-status-grid">
          {INDIA_CITIES.map((city) => (
            <div key={city.id} className="city-chip-card">
              <span className="city-chip-name">{city.name}</span>
              <span className="city-chip-state">{city.state}</span>
              <span
                className={`badge ${
                  city.status === 'active' ? 'badge-green' : 'badge-blue'
                }`}
              >
                {city.status === 'active' ? 'GTFS ACTIVE' : 'OSM SEARCH'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Admin GTFS stops.txt Importer */}
      <div className="data-card">
        <div className="data-card-header">
          <Upload size={20} aria-hidden="true" />
          <h2>Admin GTFS Stop Importer (stops.txt / CSV)</h2>
        </div>
        <p className="data-card-desc">
          Import stops for a new Indian city using standard GTFS{' '}
          <code>stops.txt</code> columns (
          <code>stop_id,stop_name,stop_lat,stop_lon</code>).
        </p>

        <form className="importer-form" onSubmit={handleImportSubmit}>
          <div className="importer-row-3">
            <label className="importer-field">
              <span>City</span>
              <input
                type="text"
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                required
              />
            </label>
            <label className="importer-field">
              <span>State</span>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                required
              />
            </label>
            <label className="importer-field">
              <span>Data Source</span>
              <input
                type="text"
                value={dataSource}
                onChange={(e) => setDataSource(e.target.value)}
                required
              />
            </label>
          </div>

          <label className="importer-field">
            <span>Upload GTFS stops.txt / CSV File</span>
            <input
              type="file"
              accept=".txt,.csv,text/csv,text/plain"
              onChange={handleFileChange}
            />
          </label>

          <label className="importer-field">
            <span>Or Paste CSV Content</span>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`stop_id,stop_name,stop_lat,stop_lon\nMDU01,Mattuthavani Bus Stand,9.9403,78.1558\nMDU02,Periyar Bus Stand,9.9149,78.1112`}
            />
          </label>

          {importFeedback && (
            <div
              className={`importer-feedback is-${importFeedback.type}`}
              role="alert"
            >
              {importFeedback.type === 'success' ? (
                <CheckCircle2 size={18} aria-hidden="true" />
              ) : (
                <AlertCircle size={18} aria-hidden="true" />
              )}
              <span>{importFeedback.text}</span>
            </div>
          )}

          <button type="submit" className="btn btn-secondary">
            <Upload size={18} aria-hidden="true" />
            <span>Validate &amp; Import Stops</span>
          </button>
        </form>
      </div>
    </div>
  );
}
