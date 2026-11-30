import { DEFAULT_ALERT_CONFIG } from '../utils/alertEngine';
import { DEFAULT_NOTIFICATION_CHANNELS } from '../services/alertOutputService';

const RECENT_KEY = 'safar_recent_destinations_v1';
const SAVED_KEY = 'safar_saved_places_v1';
const LANGUAGE_KEY = 'safar_language_v1';
const ALERT_CONFIG_KEY = 'safar_alert_config_v1';
const ALERT_LOG_KEY = 'safar_alert_history_v1';
const CHANNELS_KEY = 'safar_notification_channels_v1';
const ONBOARDING_KEY = 'safar_onboarding_done_v1';
const ACCESSIBILITY_KEY = 'safar_accessibility_v1';
const TRAVEL_MODE_KEY = 'safar_travel_mode_v1';

const VALID_LANGS = new Set(['en', 'ta', 'hi', 'te', 'ml', 'kn']);
const MAX_RECENT = 5;
const MAX_ALERT_LOG = 30;

export const DEFAULT_ACCESSIBILITY = {
  largeText: false,
  highContrast: false,
  reducedMotion: false,
};

export function getStoredLanguage() {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_KEY);
    return VALID_LANGS.has(saved) ? saved : 'en';
  } catch {
    return 'en';
  }
}

export function getStoredTravelMode() {
  try {
    const saved = window.localStorage.getItem(TRAVEL_MODE_KEY);
    return saved === 'highway' ? 'highway' : 'city';
  } catch {
    return 'city';
  }
}

export function saveStoredTravelMode(mode) {
  try {
    window.localStorage.setItem(TRAVEL_MODE_KEY, mode === 'highway' ? 'highway' : 'city');
  } catch {
    // Ignore storage errors
  }
}

export function saveStoredLanguage(lang) {
  try {
    window.localStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

export function getOnboardingCompleted() {
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setOnboardingCompleted(done = true) {
  try {
    if (done) {
      window.localStorage.setItem(ONBOARDING_KEY, 'true');
    } else {
      window.localStorage.removeItem(ONBOARDING_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getStoredAccessibility() {
  try {
    const raw = window.localStorage.getItem(ACCESSIBILITY_KEY);
    if (!raw) return DEFAULT_ACCESSIBILITY;
    return { ...DEFAULT_ACCESSIBILITY, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ACCESSIBILITY;
  }
}

export function saveStoredAccessibility(prefs) {
  try {
    window.localStorage.setItem(ACCESSIBILITY_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function getRecentDestinations() {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addRecentDestination(destination) {
  if (!destination || !destination.id) return getRecentDestinations();
  const current = getRecentDestinations();
  const filtered = current.filter((item) => item.id !== destination.id);
  const updated = [destination, ...filtered].slice(0, MAX_RECENT);

  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearRecentDestinations() {
  try {
    window.localStorage.removeItem(RECENT_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function getSavedPlaces() {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertSavedPlace(stop, label = 'Saved Stop') {
  if (!stop || !stop.id) return getSavedPlaces();
  const current = getSavedPlaces();
  const existingIdx = current.findIndex((item) => item.id === stop.id);
  const entry = {
    ...stop,
    savedLabel: label || 'Saved Stop',
    savedAt: new Date().toISOString(),
  };

  let updated;
  if (existingIdx >= 0) {
    updated = current.map((item, idx) => (idx === existingIdx ? entry : item));
  } else {
    updated = [entry, ...current];
  }

  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function removeSavedPlace(stopId) {
  const current = getSavedPlaces();
  const updated = current.filter((item) => item.id !== stopId);
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearAllSavedPlaces() {
  try {
    window.localStorage.removeItem(SAVED_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function getStoredAlertConfig() {
  try {
    const raw = window.localStorage.getItem(ALERT_CONFIG_KEY);
    if (!raw) return DEFAULT_ALERT_CONFIG;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.thresholds)) {
      return DEFAULT_ALERT_CONFIG;
    }
    return {
      ...DEFAULT_ALERT_CONFIG,
      ...parsed,
    };
  } catch {
    return DEFAULT_ALERT_CONFIG;
  }
}

export function saveStoredAlertConfig(config) {
  try {
    window.localStorage.setItem(ALERT_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function getStoredAlertHistory() {
  try {
    const raw = window.localStorage.getItem(ALERT_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendStoredAlertHistory(newRecords) {
  if (!Array.isArray(newRecords) || newRecords.length === 0) {
    return getStoredAlertHistory();
  }
  const current = getStoredAlertHistory();
  const updated = [...newRecords, ...current].slice(0, MAX_ALERT_LOG);
  try {
    window.localStorage.setItem(ALERT_LOG_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearStoredAlertHistory() {
  try {
    window.localStorage.removeItem(ALERT_LOG_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}

export function getStoredNotificationChannels() {
  try {
    const raw = window.localStorage.getItem(CHANNELS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_CHANNELS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_NOTIFICATION_CHANNELS,
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
    };
  } catch {
    return DEFAULT_NOTIFICATION_CHANNELS;
  }
}

export function saveStoredNotificationChannels(channels) {
  try {
    window.localStorage.setItem(CHANNELS_KEY, JSON.stringify(channels));
  } catch {
    // Ignore storage errors
  }
}
