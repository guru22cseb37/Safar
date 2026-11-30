import { describe, it, expect } from 'vitest';
import {
  DEFAULT_NOTIFICATION_CHANNELS,
  SUPPORTED_LANGUAGES,
  CONDUCTOR_PHRASES,
  VOICE_TEMPLATES,
  buildVoiceAnnouncementText,
  buildJourneyShareData,
  getBrowserNotificationPermission,
  dispatchAlertOutputs,
} from './alertOutputService';

describe('alertOutputService', () => {
  it('supports all 6 Indian languages for voice announcements and conductor cards', () => {
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual([
      'en',
      'ta',
      'hi',
      'te',
      'ml',
      'kn',
    ]);

    for (const lang of SUPPORTED_LANGUAGES) {
      expect(VOICE_TEMPLATES[lang.code]).toBeDefined();
      expect(CONDUCTOR_PHRASES[lang.code]).toBeDefined();
      const text = buildVoiceAnnouncementText(
        { id: 'alert-arrival', headline: 'ARRIVAL', message: 'Fallback' },
        'Koyambedu',
        lang.code
      );
      expect(text).toContain('Koyambedu');
    }
  });

  it('builds manual share text and WhatsApp URL cleanly', () => {
    const share = buildJourneyShareData({
      destinationName: 'Tambaram',
      distanceLabel: '3.4 km',
      etaLabel: '~12 min',
    });
    expect(share.text).toContain('Tambaram');
    expect(share.text).toContain('3.4 km');
    expect(share.whatsappUrl).toContain('https://wa.me/?text=');
  });

  it('safely handles unsupported browser APIs in non-browser/node test environments', () => {
    expect(getBrowserNotificationPermission()).toBe('unsupported');

    const result = dispatchAlertOutputs({
      alert: {
        id: 'alert-5km',
        headline: 'DESTINATION APPROACHING',
        message: '5 km remaining',
        visualState: 'yellow',
      },
      destinationName: 'Tambaram',
      language: 'en',
      channels: DEFAULT_NOTIFICATION_CHANNELS,
    });

    expect(result).toEqual({
      sound: false,
      vibration: false,
      voice: false,
      browserNotification: false,
    });
  });

  it('respects disabled channel flags without throwing', () => {
    const result = dispatchAlertOutputs({
      alert: { id: 'alert-500m', headline: 'CLOSE', message: '500 m' },
      destinationName: 'Guindy',
      channels: {
        soundEnabled: false,
        vibrationEnabled: false,
        voiceEnabled: false,
        browserNotificationsEnabled: false,
      },
    });
    expect(result).toEqual({
      sound: false,
      vibration: false,
      voice: false,
      browserNotification: false,
    });
  });
});
