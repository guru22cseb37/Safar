# Safar — Application Architecture Plan

**Safar** (*Smart Bus Stop Alert & Passenger Navigation System for India*) is a mobile-first, accessible web application designed to help bus passengers — especially first-time visitors and travellers in unfamiliar cities — never miss their destination stop.

---

## 1. High-Level System Architecture

```text
+-------------------------------------------------------------------+
|                   Passenger Device (Browser / PWA)                |
|                                                                   |
|  React UI (Mobile-first, High Contrast, EN / TA / Multi-lang)     |
|   ├── Destination Search & Route Selector                         |
|   ├── Interactive Map (Leaflet + OpenStreetMap) [Phase 2]         |
|   ├── Live GPS Tracker (Geolocation API) [Phase 3]                |
|   ├── Local Alert Engine (Distance, Hysteresis, Validation) [P4]  |
|   └── Multi-Modal Alerts (Audio, Vibration, Speech, Web Push)[P5] |
|                                                                   |
|  Local Persistence: localStorage / IndexedDB (Saved & Recent)     |
|  Service Worker: Offline shell & asset caching [Phase 9]          |
+---------------------------------+---------------------------------+
                                  | HTTPS REST API (Stop/Route Lookup)
                                  | *Core GPS & alert math stays local*
                                  v
+-------------------------------------------------------------------+
|                Backend API (Node.js + Express.js) [Phase 7]       |
|                                                                   |
|  ├── /api/v1/cities        (Supported cities & metadata)          |
|  ├── /api/v1/stops         (Search, nearby spatial queries)       |
|  ├── /api/v1/routes        (Route directions & stop sequences)    |
|  └── /api/v1/admin/import  (Verified GTFS / OSM data ingestion)   |
|                                                                   |
|  Security: Helmet, Rate Limiting, Input Validation, CORS          |
+---------------------------------+---------------------------------+
                                  |
          +-----------------------+-----------------------+
          v                                               v
+-------------------------+               +-------------------------+
| MongoDB Atlas [Phase 7] |               | Optional n8n [Future]   |
| (GeoJSON 2dsphere index)|               | - GTFS/OSM import jobs  |
| - States & Cities       |               | - Route validation      |
| - Agencies & Routes     |               | - Error / health alerts |
| - Stops & Sequences     |               | *Never handles live GPS |
| - Data Source & Quality |               |  or automated calls*    |
+-------------------------+               +-------------------------+
```

---

## 2. Core Architectural Principles

1. **Local-First Alert Engine**: All distance calculations (Haversine + route-aware proximity), GPS accuracy filtering, consecutive-reading validation, and alert threshold triggers run **directly on the passenger's device**. A dropped mobile signal or temporarily unavailable backend never interrupts an active stop alert.
2. **Privacy by Design**: Live GPS coordinates stay in memory during an active journey. Safar does not upload continuous breadcrumb history to any server or third-party automation tool.
3. **Honest Browser Limitations**: Standard mobile browsers throttle or suspend JavaScript and Geolocation when the screen is locked or the browser is minimized. Safar discloses this clearly and separates the GPS/Alert abstractions (`services/location/`, `services/alerts/`) so a future **native Android bridge** (e.g., Capacitor foreground service or Kotlin/React Native background location service) can plug in without rewriting the UI or alert engine.
4. **Data Integrity**: Real public transport data (GTFS, OpenStreetMap, state transport datasets) is modeled with `dataSource`, `dataQuality`, and `lastUpdated`. Any sample stops used during early phases are explicitly tagged `isDemo: true` and displayed with a `DEMO DATA` badge.
5. **No Automated Phone Calls**: Alerts rely strictly on visual banners, audio chimes, device vibration, Web Speech voice announcements, and browser/PWA notifications.

---

## 3. Target Project Structure

```text
safar/
├── client/                     # React + Vite frontend (Phases 1–6, 9)
│   ├── public/                 # Icons, manifest (Phase 9)
│   └── src/
│       ├── assets/             # Logos and vector graphics
│       ├── components/
│       │   ├── common/         # Reusable UI primitives (Button, Badge, Card, AlertBanner)
│       │   ├── home/           # Homepage-specific sections
│       │   ├── layout/         # Navbar, MobileTabBar, Footer, PageShell
│       │   ├── map/            # Leaflet map & stop markers (Phase 2)
│       │   └── journey/        # Live journey & alert screens (Phases 3–5)
│       ├── context/            # LanguageContext, JourneyContext, SettingsContext
│       ├── data/               # Clearly labeled DEMO DATA + i18n dictionaries
│       ├── hooks/              # Custom hooks (useGeolocation, useAlertEngine, etc.)
│       ├── pages/              # Home, Search, Journey, Map, Notifications, Saved, Profile, About
│       ├── services/           # API client, localStorage wrapper, audio/speech/location services
│       ├── styles/             # Design tokens, global styles, accessibility utilities
│       └── utils/              # Distance math, coordinate validation, formatting
├── server/                     # Node.js + Express + Mongoose API (Phase 7)
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/             # State, City, Agency, Route, Stop schemas
│       ├── routes/
│       ├── services/
│       └── utils/
├── docs/
│   └── ARCHITECTURE.md
└── README.md
```

---

## 4. India-Wide Scalable Data Model (Designed for Phase 6–7)

To expand from one initial city (e.g., Chennai) to Madurai, Coimbatore, Bengaluru, Hyderabad, Mumbai, Delhi, Kochi, Kolkata, and Trichy without frontend rewrites, the data model separates geography, agencies, routes, and stops:

- **State**: `{ code, name, languages[] }`
- **City**: `{ id, name, localNames, stateCode, center: [lng, lat], defaultZoom, isActive }`
- **Agency**: `{ id, name, shortName, cityId, website }` (e.g., MTC Chennai)
- **Stop**: `{ stopId, name, localNames, location: GeoJSON Point, cityId, stateCode, landmarks[], dataSource, dataQuality, lastUpdated, isDemo }`
- **Route**: `{ routeId, routeNumber, agencyId, cityId, direction, originStopId, destinationStopId, stops: [{ stopId, sequence, distanceFromStartMeters }], geometry: GeoJSON LineString, dataSource, dataQuality, lastUpdated }`

---

## 5. Development Phases

| Phase | Scope | Status |
| :--- | :--- | :--- |
| **Phase 1** | Architecture plan, responsive accessible UI, complete Homepage, navigation shell, EN/TA i18n foundation | **Current** |
| **Phase 2** | Destination search page & interactive Leaflet + OpenStreetMap stop picker | Planned |
| **Phase 3** | Live Browser Geolocation tracking, accuracy filtering, stationary detection & GPS simulator | Planned |
| **Phase 4** | Distance calculation & hysteresis-validated multi-threshold alert engine | Planned |
| **Phase 5** | Audible alert, vibration, Web Speech voice announcements & browser notifications | Planned |
| **Phase 6** | Real verifiable bus stop & route dataset for one initial city | Planned |
| **Phase 7** | Node.js + Express + MongoDB Atlas backend & admin data import | Planned |
| **Phase 8** | Optional user preferences & saved places sync | Planned |
| **Phase 9** | Progressive Web App (manifest, service worker, offline cache) | Planned |
| **Phase 10–12** | Real-bus field testing, native Android architecture, India-wide expansion | Planned |
