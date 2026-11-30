const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export async function fetchNearbyPlaces({ lat, lng, category = 'all' }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { places: [], source: 'none' };
  }

  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    category,
  });

  const response = await fetch(`${API_BASE}/places/nearby?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Nearby places request failed (${response.status})`);
  }
  return response.json();
}
