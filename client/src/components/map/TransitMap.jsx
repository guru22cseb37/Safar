import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { Plus, Minus, Crosshair, AlertTriangle } from 'lucide-react';
import { CATEGORY_LABELS, isValidCoordinate } from '../../utils/geoUtils';
import './TransitMap.css';

const DEFAULT_CENTER = [13.06, 80.22];
const DEFAULT_ZOOM = 12;

function createMarkerIcon(variant) {
  const styles = {
    user: {
      html: '<div class="map-pin-user"><span class="map-pin-user-core"></span></div>',
      size: [26, 26],
      anchor: [13, 13],
    },
    destination: {
      html: '<div class="map-pin-dest"><span>STOP</span></div>',
      size: [42, 42],
      anchor: [21, 21],
    },
    origin: {
      html: '<div class="map-pin-origin"><span>START</span></div>',
      size: [42, 26],
      anchor: [21, 13],
    },
    stop: {
      html: '<div class="map-pin-stop"></div>',
      size: [18, 18],
      anchor: [9, 9],
    },
    routeStop: {
      html: '<div class="map-pin-route-stop"></div>',
      size: [20, 20],
      anchor: [10, 10],
    },
  };

  const config = styles[variant] || styles.stop;
  return L.divIcon({
    className: 'safar-div-icon',
    html: config.html,
    iconSize: config.size,
    iconAnchor: config.anchor,
    popupAnchor: [0, -14],
  });
}

const ICONS = {
  user: createMarkerIcon('user'),
  destination: createMarkerIcon('destination'),
  origin: createMarkerIcon('origin'),
  stop: createMarkerIcon('stop'),
  routeStop: createMarkerIcon('routeStop'),
};

function MapEventBridge({ onMapTap, mapRef }) {
  const map = useMap();

  useEffect(() => {
    mapRef.current = map;
  }, [map, mapRef]);

  useMapEvents({
    click(e) {
      if (onMapTap && isValidCoordinate(e.latlng.lat, e.latlng.lng)) {
        onMapTap(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  return null;
}

function AutoFitBounds({ focusTarget }) {
  const map = useMap();

  useEffect(() => {
    if (!focusTarget) return;
    if (focusTarget.bounds && focusTarget.bounds.length >= 2) {
      map.fitBounds(focusTarget.bounds, { padding: [48, 48], maxZoom: 14 });
    } else if (
      focusTarget.point &&
      isValidCoordinate(focusTarget.point[0], focusTarget.point[1])
    ) {
      map.setView(focusTarget.point, focusTarget.zoom || 14, { animate: true });
    }
  }, [focusTarget, map]);

  return null;
}

export default function TransitMap({
  stops = [],
  userCoords = null,
  selectedOrigin = null,
  selectedDestination = null,
  routeStops = [],
  onSelectStop,
  onMapTap,
  height = '440px',
}) {
  const mapRef = useRef(null);
  const [tileErrorCount, setTileErrorCount] = useState(0);
  const [focusRequest, setFocusRequest] = useState(null);

  const routeStopIds = new Set(routeStops.map((s) => s.id));
  const polylinePoints = routeStops
    .filter((s) => isValidCoordinate(s.lat, s.lng))
    .map((s) => [s.lat, s.lng]);

  useEffect(() => {
    if (polylinePoints.length >= 2) {
      setFocusRequest({ bounds: polylinePoints });
    } else if (
      selectedDestination &&
      isValidCoordinate(selectedDestination.lat, selectedDestination.lng)
    ) {
      setFocusRequest({
        point: [selectedDestination.lat, selectedDestination.lng],
        zoom: 14,
      });
    } else if (userCoords && isValidCoordinate(userCoords.lat, userCoords.lng)) {
      setFocusRequest({
        point: [userCoords.lat, userCoords.lng],
        zoom: 14,
      });
    }
  }, [selectedDestination?.id, routeStops.length]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();

  const handleRecenter = () => {
    if (
      userCoords &&
      isValidCoordinate(userCoords.lat, userCoords.lng) &&
      selectedDestination &&
      isValidCoordinate(selectedDestination.lat, selectedDestination.lng)
    ) {
      mapRef.current?.fitBounds(
        [
          [userCoords.lat, userCoords.lng],
          [selectedDestination.lat, selectedDestination.lng],
        ],
        { padding: [52, 52], maxZoom: 14 }
      );
      return;
    }
    if (
      selectedDestination &&
      isValidCoordinate(selectedDestination.lat, selectedDestination.lng)
    ) {
      mapRef.current?.setView(
        [selectedDestination.lat, selectedDestination.lng],
        14,
        { animate: true }
      );
      return;
    }
    if (userCoords && isValidCoordinate(userCoords.lat, userCoords.lng)) {
      mapRef.current?.setView([userCoords.lat, userCoords.lng], 14, {
        animate: true,
      });
      return;
    }
    if (polylinePoints.length >= 2) {
      mapRef.current?.fitBounds(polylinePoints, { padding: [48, 48] });
      return;
    }
    mapRef.current?.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: true });
  };

  const visibleStopsMap = new Map();
  for (const s of routeStops) {
    if (isValidCoordinate(s.lat, s.lng)) visibleStopsMap.set(s.id, s);
  }
  for (const s of stops) {
    if (isValidCoordinate(s.lat, s.lng)) visibleStopsMap.set(s.id, s);
  }
  const visibleStops = Array.from(visibleStopsMap.values()).filter(
    (stop) =>
      stop.id !== selectedDestination?.id && stop.id !== selectedOrigin?.id
  );

  return (
    <div className="transit-map-wrapper" style={{ '--map-height': height }}>
      {tileErrorCount > 2 && (
        <div className="map-tile-warning" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            Map tiles could not load (check internet connection). Stop pins and
            list selection still work.
          </span>
          <button
            type="button"
            className="map-retry-btn"
            onClick={() => setTileErrorCount(0)}
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="transit-map-frame">
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={DEFAULT_ZOOM}
          zoomControl={false}
          className="leaflet-host"
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{
              tileerror: () => setTileErrorCount((c) => c + 1),
            }}
          />

          <MapEventBridge onMapTap={onMapTap} mapRef={mapRef} />
          <AutoFitBounds focusTarget={focusRequest} />

          {polylinePoints.length >= 2 && (
            <Polyline
              positions={polylinePoints}
              pathOptions={{
                color: '#1D4ED8',
                weight: 5,
                opacity: 0.85,
              }}
            />
          )}

          {userCoords && isValidCoordinate(userCoords.lat, userCoords.lng) && (
            <>
              {typeof userCoords.accuracyMeters === 'number' && (
                <Circle
                  center={[userCoords.lat, userCoords.lng]}
                  radius={Math.min(userCoords.accuracyMeters, 1500)}
                  pathOptions={{
                    color: '#2563EB',
                    fillColor: '#60A5FA',
                    fillOpacity: 0.18,
                    weight: 1.5,
                  }}
                />
              )}
              <Marker
                position={[userCoords.lat, userCoords.lng]}
                icon={ICONS.user}
              >
                <Popup>
                  <strong>Your Current GPS Location</strong>
                  <br />
                  Accuracy: ±{userCoords.accuracyMeters} m
                </Popup>
              </Marker>
            </>
          )}

          {selectedOrigin &&
            !selectedOrigin.isGps &&
            isValidCoordinate(selectedOrigin.lat, selectedOrigin.lng) && (
              <Marker
                position={[selectedOrigin.lat, selectedOrigin.lng]}
                icon={ICONS.origin}
              >
                <Popup>
                  <strong>Boarding / Start:</strong> {selectedOrigin.name}
                </Popup>
              </Marker>
            )}

          {visibleStops.map((stop) => {
            const isOnRoute = routeStopIds.has(stop.id);
            return (
              <Marker
                key={stop.id}
                position={[stop.lat, stop.lng]}
                icon={isOnRoute ? ICONS.routeStop : ICONS.stop}
              >
                <Popup>
                  <div className="map-popup-content">
                    <span
                      className="map-popup-badge"
                      style={{ backgroundColor: '#dcfce7', color: '#15803d' }}
                    >
                      {stop.dataQuality === 'osm-live'
                        ? 'OSM LIVE'
                        : 'VERIFIED GTFS'}
                    </span>
                    <strong className="map-popup-title">{stop.name}</strong>
                    <span className="map-popup-meta">
                      {stop.area}, {stop.city} •{' '}
                      {CATEGORY_LABELS[stop.category] || 'Stop'}
                    </span>
                    {onSelectStop && (
                      <button
                        type="button"
                        className="map-popup-btn"
                        onClick={() => onSelectStop(stop)}
                      >
                        Select as Destination
                      </button>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {selectedDestination &&
            isValidCoordinate(
              selectedDestination.lat,
              selectedDestination.lng
            ) && (
              <Marker
                position={[selectedDestination.lat, selectedDestination.lng]}
                icon={ICONS.destination}
              >
                <Popup>
                  <div className="map-popup-content">
                    <span className="map-popup-badge">
                      {selectedDestination.isCustomPin
                        ? 'CUSTOM MAP PIN'
                        : 'SELECTED STOP'}
                    </span>
                    <strong className="map-popup-title">
                      {selectedDestination.name}
                    </strong>
                    <span className="map-popup-meta">
                      {selectedDestination.lat.toFixed(4)},{' '}
                      {selectedDestination.lng.toFixed(4)}
                    </span>
                  </div>
                </Popup>
              </Marker>
            )}
        </MapContainer>

        <div className="map-controls" aria-label="Map controls">
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={handleZoomIn}
            aria-label="Zoom in"
          >
            <Plus size={22} />
          </button>
          <button
            type="button"
            className="map-ctrl-btn"
            onClick={handleZoomOut}
            aria-label="Zoom out"
          >
            <Minus size={22} />
          </button>
          <button
            type="button"
            className="map-ctrl-btn map-recenter-btn"
            onClick={handleRecenter}
            aria-label="Recenter map"
            title="Recenter map"
          >
            <Crosshair size={22} />
          </button>
        </div>
      </div>
    </div>
  );
}
