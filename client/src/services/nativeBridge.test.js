import { describe, it, expect, afterEach } from 'vitest';
import {
  getRuntimePlatform,
  getNativeBackgroundGeolocationPlugin,
} from './nativeBridge';

describe('nativeBridge', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    globalThis.window = originalWindow;
  });

  it('defaults to web platform when Capacitor is not present', () => {
    globalThis.window = {};
    expect(getRuntimePlatform()).toEqual({
      platform: 'web',
      isNative: false,
      supportsBackgroundForegroundService: false,
    });
    expect(getNativeBackgroundGeolocationPlugin()).toBeNull();
  });

  it('detects native Android Capacitor container and foreground plugin', () => {
    const fakePlugin = { addWatcher: () => {} };
    globalThis.window = {
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
        Plugins: {
          BackgroundGeolocation: fakePlugin,
        },
      },
    };

    expect(getRuntimePlatform()).toEqual({
      platform: 'android',
      isNative: true,
      supportsBackgroundForegroundService: true,
    });
    expect(getNativeBackgroundGeolocationPlugin()).toBe(fakePlugin);
  });
});
