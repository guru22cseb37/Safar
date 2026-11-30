# Safar — Real-Device & Bus Journey Field Testing Guide (Phase 10)

Before relying on Safar for unfamiliar city travel, validate behavior on real mobile devices and live bus routes using this structured protocol.

---

## 1. Pre-Test Setup

1. **Deploy or serve over HTTPS**: Mobile browsers block `navigator.geolocation` on non-HTTPS origins (except `localhost`). Test via your Vercel HTTPS preview URL or an HTTPS tunnel.
2. **Verify Device Settings**:
   - Turn **Location / GPS** ON (`High Accuracy` mode on Android).
   - Raise media/notification volume so you can hear voice announcements inside a moving bus.
   - Open Safar and tap **Test Alert** on `/notifications` to confirm sound, vibration, voice, and browser notification permissions work.
3. **Check Battery & Screen Settings**:
   - Remember: a normal web browser can pause GPS if the screen is locked. Keep the Safar `/journey` tab visible during final kilometres, or test screen-timeout behavior intentionally and note results.

---

## 2. Live Bus Test Checklist

Test on a familiar local route first (e.g., 8–12 km corridor with 6+ stops):

| Check | What to Observe | Pass Criteria |
| :--- | :--- | :--- |
| **GPS Acquisition** | Start journey at boarding stop | Shows green `GPS Tracking Active` and accuracy `< 50 m` near window |
| **Stationary Detection** | Wait at a traffic signal >= 30s | Pill updates to `Stationary (Bus stopped / traffic)` without errors |
| **5 km / 3 km Alerts** | Cross 5 km and 3 km thresholds | Banner turns **Yellow**, chime + voice play once, no duplicate alerts |
| **1 km Alert** | Cross 1 km threshold | Banner turns **Orange** (`PREPARE TO GET DOWN`) |
| **500 m Urgent Alert** | Cross 500 m threshold | Banner turns **Red** (`DESTINATION VERY CLOSE`) |
| **Arrival Alert** | Reach stop with accuracy `<= 100 m` | Banner turns **Green** (`DESTINATION REACHED`) |
| **Confirm Arrival** | Tap **Confirm Arrival & Stop Tracking** | Tracking ends cleanly and stops battery drain |
| **Poor GPS Guard** | Test inside basement / concrete terminal (`> 150 m`) | Low-accuracy banner shows; no false arrival triggers |
| **Offline Continuity** | Turn Airplane Mode ON (keep GPS ON) mid-trip | Offline banner appears; distance & alerts still trigger |

---

## 3. Recording Field Issues

If an alert triggers late, early, or misses a stop:
- Record the **device model**, **Android/iOS version**, **browser**, **GPS accuracy reported**, and **whether screen was on or locked**.
- Use the feedback endpoint (`POST /api/v1/n8n/feedback`) or GitHub issues to log missing or misplaced stop coordinates.
