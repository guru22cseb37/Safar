/**
 * Native Platform Bridge (Capacitor Android Foreground Service)
 *
 * Detects whether Safar is running inside a standard Web Browser / PWA
 * or inside a native Capacitor Android container so hardware services
 * (`locationService`, `alertOutputService`) can route to native Foreground
 * Services without changing React UI or alert engine code.
 */

export function getRuntimePlatform() {
  if (typeof window !== 'undefined' && window.Capacitor) {
    const cap = window.Capacitor;
    const isNative =
      typeof cap.isNativePlatform === 'function'
        ? cap.isNativePlatform()
        : Boolean(cap.isNative);

    if (isNative) {
      return {
        platform:
          typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'android',
        isNative: true,
        supportsBackgroundForegroundService: true,
      };
    }
  }

  return {
    platform: 'web',
    isNative: false,
    supportsBackgroundForegroundService: false,
  };
}

/**
 * Returns an optional Capacitor BackgroundGeolocation plugin instance
 * if packaged in native Android; returns null in standard web browsers.
 */
export function getNativeBackgroundGeolocationPlugin() {
  if (typeof window === 'undefined') return null;
  const plugins = window.Capacitor?.Plugins;
  return plugins?.BackgroundGeolocation || null;
}

/**
 * Start persistent Android Foreground GPS watcher when running inside Capacitor.
 * Falls back cleanly to null in web browsers.
 */
export async function startNativeForegroundWatcher({
  destinationName,
  onLocation,
  onError,
}) {
  const plugin = getNativeBackgroundGeolocationPlugin();
  if (!plugin || typeof plugin.addWatcher !== 'function') return null;

  try {
    const watcherId = await plugin.addWatcher(
      {
        backgroundTitle: 'Safar Bus Stop Alert Active',
        backgroundMessage: destinationName
          ? `Tracking distance to ${destinationName}`
          : 'Monitoring your live bus stop arrival',
        requestPermissions: true,
        stale: false,
        distanceFilter: 15,
      },
      (location, error) => {
        if (error) {
          onError?.(error);
          return;
        }
        if (location) {
          onLocation?.({
            lat: location.latitude,
            lng: location.longitude,
            accuracyMeters: Math.round(location.accuracy || 25),
            speedMps: typeof location.speed === 'number' ? location.speed : null,
            timestamp: location.time || Date.now(),
          });
        }
      }
    );
    return watcherId;
  } catch (err) {
    onError?.(err);
    return null;
  }
}

export async function stopNativeForegroundWatcher(watcherId) {
  const plugin = getNativeBackgroundGeolocationPlugin();
  if (!plugin || !watcherId || typeof plugin.removeWatcher !== 'function') {
    return false;
  }
  try {
    await plugin.removeWatcher({ id: watcherId });
    return true;
  } catch {
    return false;
  }
}
