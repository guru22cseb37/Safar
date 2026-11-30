/**
 * PWA Service
 *
 * Registers the Service Worker in production/supported browsers,
 * tracks online/offline status, and manages install prompt events.
 */

export function isServiceWorkerSupported() {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}

export function isRunningStandalonePwa() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    window.navigator?.standalone === true
  );
}

export async function registerServiceWorker() {
  if (!isServiceWorkerSupported()) {
    return { registered: false, reason: 'unsupported' };
  }

  // Only register in production builds or explicit localhost secure context
  if (import.meta.env?.DEV) {
    return { registered: false, reason: 'dev-mode' };
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });
    return { registered: true, registration };
  } catch (err) {
    return { registered: false, reason: err.message };
  }
}
