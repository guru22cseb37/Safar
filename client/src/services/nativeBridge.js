/**
 * Native Platform Bridge (Phase 11 Preparation)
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
