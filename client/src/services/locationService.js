import {
  getRuntimePlatform,
  getNativeBackgroundGeolocationPlugin,
} from './nativeBridge';

/**
 * Location Service
 *
 * Isolates Geolocation calls. In web browsers/PWAs it uses `navigator.geolocation`.
 * When packaged inside a native Capacitor Android build with a foreground
 * background-geolocation plugin, `watchUserLocation` routes through the native
 * foreground service automatically.
 */

export function isGeolocationSupported() {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

export function isSecureLocationContext() {
  if (typeof window === 'undefined') return true;
  if (getRuntimePlatform().isNative) return true;
  return (
    window.isSecureContext ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  );
}

function mapGeolocationError(err) {
  let messageKey = 'genericError';
  if (err?.code === 1) messageKey = 'denied';
  else if (err?.code === 2) messageKey = 'unavailable';
  else if (err?.code === 3) messageKey = 'timeout';

  return {
    status: 'error',
    code: err?.code ?? 'UNKNOWN',
    messageKey,
  };
}

export function checkCurrentLocation(options = {}) {
  return new Promise((resolve) => {
    if (!isGeolocationSupported()) {
      resolve({
        status: 'error',
        code: 'UNSUPPORTED',
        messageKey: 'unsupported',
      });
      return;
    }

    if (!isSecureLocationContext()) {
      resolve({
        status: 'error',
        code: 'INSECURE_CONTEXT',
        messageKey: 'requiresHttps',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          status: 'success',
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyMeters: Math.round(position.coords.accuracy),
          speedMps:
            typeof position.coords.speed === 'number'
              ? position.coords.speed
              : null,
          timestamp: position.timestamp || Date.now(),
        });
      },
      (err) => resolve(mapGeolocationError(err)),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 15000,
        ...options,
      }
    );
  });
}

/**
 * Start continuous GPS watching.
 * Uses native Android foreground service if running inside Capacitor with
 * BackgroundGeolocation plugin; otherwise uses browser `watchPosition`.
 */
export function watchUserLocation({
  onPosition,
  onError,
  batterySaver = false,
}) {
  const nativeBgGeo = getNativeBackgroundGeolocationPlugin();
  if (nativeBgGeo && typeof nativeBgGeo.addWatcher === 'function') {
    let watcherId = null;
    let cancelled = false;

    nativeBgGeo
      .addWatcher(
        {
          backgroundTitle: 'Safar is monitoring your bus stop',
          backgroundMessage: 'Active GPS tracking for destination alerts',
          requestPermissions: true,
          stale: false,
          distanceFilter: batterySaver ? 40 : 15,
        },
        (location, err) => {
          if (cancelled) return;
          if (err) {
            onError?.({
              status: 'error',
              code: err.code || 'NATIVE_ERR',
              messageKey:
                err.code === 'NOT_AUTHORIZED' ? 'denied' : 'unavailable',
            });
            return;
          }
          if (location) {
            onPosition?.({
              lat: location.latitude,
              lng: location.longitude,
              accuracyMeters: Math.round(location.accuracy || 25),
              speedMps: typeof location.speed === 'number' ? location.speed : null,
              timestamp: location.time || Date.now(),
            });
          }
        }
      )
      .then((id) => {
        if (cancelled && typeof nativeBgGeo.removeWatcher === 'function') {
          nativeBgGeo.removeWatcher({ id });
        } else {
          watcherId = id;
        }
      })
      .catch(() => {
        onError?.({
          status: 'error',
          code: 'NATIVE_INIT_FAILED',
          messageKey: 'unavailable',
        });
      });

    return () => {
      cancelled = true;
      if (watcherId && typeof nativeBgGeo.removeWatcher === 'function') {
        nativeBgGeo.removeWatcher({ id: watcherId });
      }
    };
  }

  if (!isGeolocationSupported()) {
    onError?.({
      status: 'error',
      code: 'UNSUPPORTED',
      messageKey: 'unsupported',
    });
    return () => {};
  }

  if (!isSecureLocationContext()) {
    onError?.({
      status: 'error',
      code: 'INSECURE_CONTEXT',
      messageKey: 'requiresHttps',
    });
    return () => {};
  }

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      onPosition?.({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracyMeters: Math.round(position.coords.accuracy),
        speedMps:
          typeof position.coords.speed === 'number'
            ? position.coords.speed
            : null,
        timestamp: position.timestamp || Date.now(),
      });
    },
    (err) => {
      onError?.(mapGeolocationError(err));
    },
    {
      enableHighAccuracy: !batterySaver,
      timeout: batterySaver ? 20000 : 12000,
      maximumAge: batterySaver ? 12000 : 3000,
    }
  );

  return () => {
    if (typeof watchId === 'number') {
      navigator.geolocation.clearWatch(watchId);
    }
  };
}
