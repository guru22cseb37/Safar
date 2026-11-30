import { describe, it, expect, beforeEach } from 'vitest';
import {
  DEFAULT_ACCESSIBILITY,
  getStoredAccessibility,
  saveStoredAccessibility,
  getOnboardingCompleted,
  setOnboardingCompleted,
  upsertSavedPlace,
  removeSavedPlace,
  clearAllSavedPlaces,
  addRecentDestination,
  clearRecentDestinations,
} from './storageService';

// Minimal in-memory localStorage mock for Node Vitest environment
function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('storageService', () => {
  beforeEach(() => {
    globalThis.window = { localStorage: createMemoryStorage() };
  });

  it('persists onboarding status and accessibility flags cleanly', () => {
    expect(getOnboardingCompleted()).toBe(false);
    setOnboardingCompleted(true);
    expect(getOnboardingCompleted()).toBe(true);

    expect(getStoredAccessibility()).toEqual(DEFAULT_ACCESSIBILITY);
    saveStoredAccessibility({ largeText: true, highContrast: true, reducedMotion: false });
    expect(getStoredAccessibility().largeText).toBe(true);
    expect(getStoredAccessibility().highContrast).toBe(true);
  });

  it('manages saved places with upsert, remove, and clear', () => {
    const stopA = { id: 's1', name: 'Adyar Depot', city: 'Chennai', lat: 13.0, lng: 80.25 };
    const stopB = { id: 's2', name: 'Guindy', city: 'Chennai', lat: 13.01, lng: 80.21 };

    upsertSavedPlace(stopA, 'Home');
    const afterB = upsertSavedPlace(stopB, 'Work');
    expect(afterB).toHaveLength(2);
    expect(afterB[0].savedLabel).toBe('Work');

    // Updating label on existing stop does not duplicate
    const updatedA = upsertSavedPlace(stopA, 'College');
    expect(updatedA).toHaveLength(2);
    expect(updatedA.find((p) => p.id === 's1')?.savedLabel).toBe('College');

    const afterRemove = removeSavedPlace('s2');
    expect(afterRemove).toHaveLength(1);

    expect(clearAllSavedPlaces()).toEqual([]);
  });

  it('deduplicates and caps recent destinations to 5 items', () => {
    for (let i = 1; i <= 7; i += 1) {
      addRecentDestination({ id: `s-${i}`, name: `Stop ${i}` });
    }
    const recent = addRecentDestination({ id: 's-5', name: 'Stop 5' });
    expect(recent).toHaveLength(5);
    expect(recent[0].id).toBe('s-5');
    expect(clearRecentDestinations()).toEqual([]);
  });
});
