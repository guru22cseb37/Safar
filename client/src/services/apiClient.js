/**
 * Backend API Client
 *
 * Connects to Safar's Express REST API (`/api/v1` via Vite proxy locally,
 * or `VITE_API_BASE_URL` in production). Core GPS tracking and distance alerts
 * continue working locally even if the backend is offline.
 */

const API_BASE = (import.meta.env?.VITE_API_BASE_URL || '/api/v1')
  .trim()
  .replace(/\/$/, '');

export async function checkBackendHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`, {
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return { reachable: false };
    const data = await res.json();
    return { reachable: true, data };
  } catch {
    return { reachable: false };
  }
}

export async function fetchBackendStops(query, limit = 25) {
  const params = new URLSearchParams({
    q: query || '',
    limit: String(limit),
  });
  const res = await fetch(`${API_BASE}/stops?${params.toString()}`, {
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) {
    throw new Error(`API stops error: HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchNearbyStopsApi({
  lat,
  lng,
  radiusMeters = 2500,
  limit = 25,
}) {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    radiusMeters: String(radiusMeters),
    limit: String(limit),
  });
  const res = await fetch(`${API_BASE}/stops/nearby?${params.toString()}`, {
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`API nearby stops error: HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchStopTips(stopId) {
  if (!stopId) return [];
  try {
    const params = new URLSearchParams({ stopId });
    const res = await fetch(`${API_BASE}/tips?${params.toString()}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.tips) ? data.tips : [];
  } catch {
    return [];
  }
}

export async function createStopTip({ stopId, stopName, city, tipText }) {
  const res = await fetch(`${API_BASE}/tips`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stopId, stopName, city, tipText }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to save exit tip.');
  }
  return res.json();
}

export async function markTipHelpful(tipId) {
  const res = await fetch(`${API_BASE}/tips/${encodeURIComponent(tipId)}/helpful`, {
    method: 'POST',
  });
  if (!res.ok) {
    throw new Error('Failed to upvote tip.');
  }
  return res.json();
}

export async function submitStopFeedback({ stopName, city, message }) {
  const res = await fetch(`${API_BASE}/n8n/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stopName, city, message }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to submit feedback');
  }
  return res.json();
}

export async function fetchCrowdSightings({ routeNumber = '', lat, lng } = {}) {
  const params = new URLSearchParams();
  if (routeNumber) params.set('routeNumber', routeNumber);
  if (typeof lat === 'number' && typeof lng === 'number') {
    params.set('lat', String(lat));
    params.set('lng', String(lng));
  }
  try {
    const res = await fetch(`${API_BASE}/sightings?${params.toString()}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.sightings) ? data.sightings : [];
  } catch {
    return [];
  }
}

export async function postCrowdSighting(payload) {
  const res = await fetch(`${API_BASE}/sightings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to share live bus sighting.');
  }
  return res.json();
}

export async function fetchSafetyPlacesApi({ lat, lng }) {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
  const res = await fetch(`${API_BASE}/safety/nearby?${params.toString()}`, {
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) {
    throw new Error(`Safety lookup failed (HTTP ${res.status})`);
  }
  return res.json();
}

export async function fetchDestinationLandmarksApi({ lat, lng }) {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
  const res = await fetch(`${API_BASE}/landmarks/nearby?${params.toString()}`, {
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) {
    throw new Error(`Landmarks lookup failed (HTTP ${res.status})`);
  }
  return res.json();
}
