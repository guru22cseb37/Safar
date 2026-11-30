# Safar — Native Android Application Architecture (Phase 11)

While the Safar PWA works well when kept open on screen, mobile operating systems suspend browser JavaScript and Geolocation when the screen is locked or the browser is minimized in a pocket. **Phase 11** prepares Safar for a native Android build using **Capacitor** + an Android Foreground Location Service.

---

## 1. How the Current Codebase Maps to Native Android

Safar intentionally isolates all hardware-dependent code inside two services plus a platform detector:

| Web Service | Native Android Replacement | Why UI & Alert Engine Stay Untouched |
| :--- | :--- | :--- |
| [nativeBridge.js](file:///c:/Users/cguru/Downloads/SAFAR/client/src/services/nativeBridge.js) | Detects `window.Capacitor.isNativePlatform()` | Automatically selects native plugins when packaged in Capacitor |
| [locationService.js](file:///c:/Users/cguru/Downloads/SAFAR/client/src/services/locationService.js) | `@capacitor-community/background-geolocation` (Foreground Service) | Delivers `{ lat, lng, accuracyMeters, timestamp }` identically to `useJourneyTracker` |
| [alertOutputService.js](file:///c:/Users/cguru/Downloads/SAFAR/client/src/services/alertOutputService.js) | `@capacitor/local-notifications` + Android `TextToSpeech` + `AudioManager` | Fires high-priority Android Notification Channels even when screen is locked |
| [alertEngine.js](file:///c:/Users/cguru/Downloads/SAFAR/client/src/utils/alertEngine.js) | **Shared unchanged** (or mirrored in Kotlin background worker) | Pure JS state machine with zero DOM dependencies |

---

## 2. Required Android Permissions (`AndroidManifest.xml`)

- `ACCESS_FINE_LOCATION` & `ACCESS_COARSE_LOCATION` — Accurate GPS distance tracking
- `FOREGROUND_SERVICE` & `FOREGROUND_SERVICE_LOCATION` — Persistent notification (`"Safar is monitoring your stop — 3.2 km remaining"`) so Android does not kill tracking in the passenger's pocket
- `POST_NOTIFICATIONS` (Android 13+) — High-priority stop arrival alerts
- `VIBRATE` — Strong pocket vibration patterns
- `WAKE_LOCK` — Briefly wake screen/audio for urgent 500 m & arrival alarms

*Note: Do NOT request `ACCESS_BACKGROUND_LOCATION` unless strictly needed; an active Foreground Service with a visible ongoing journey notification satisfies Google Play policies cleanly and respects passenger privacy.*

---

## 3. Recommended Capacitor Setup Steps (When Ready to Build APK)

```bash
cd client
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init Safar in.safar.busalert --web-dir=dist
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Recommended Android Notification Channels:
1. `safar_tracking_ongoing` — Low importance, silent persistent foreground notification while journey is active.
2. `safar_approaching` — Default importance (5 km, 3 km).
3. `safar_urgent_arrival` — High importance, heads-up alert with sound + vibration (1 km, 500 m, Arrival, Passed Stop).
