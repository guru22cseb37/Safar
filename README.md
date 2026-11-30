<div align="center">

<img src="client/public/safar-logo.png" alt="Safar Logo" width="128" />

# Safar (சஃபர் · सफ़र)

### Smart Pan-India Bus Stop Alert & Passenger Navigation System

**Never miss your bus stop again — in Chennai or anywhere across India.**

### 🌐 Live App: [https://safar-nine-ebon.vercel.app/](https://safar-nine-ebon.vercel.app/)

[![Live on Vercel](https://img.shields.io/badge/Live_App-safar--nine--ebon.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://safar-nine-ebon.vercel.app/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express_4-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://expressjs.com/)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas_2dsphere-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Leaflet](https://img.shields.io/badge/OpenStreetMap-Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![PWA Ready](https://img.shields.io/badge/PWA-Offline_Ready-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](https://web.dev/progressive-web-apps/)
[![Tests](https://img.shields.io/badge/Tests-41%20Passing-16A34A?style=for-the-badge)](#automated-testing)

[Features](#key-features) • [Pan-India Architecture](#pan-india-architecture) • [Quick Start](#quick-start) • [REST API](#rest-api-reference) • [Project Structure](#project-structure) • [Documentation](#documentation)

</div>

---

## Why Safar?

Travelling by bus in an unfamiliar city or overnight on a highway is stressful: stop names aren't always announced, signboards rush past in regional scripts, and GPS indoors drains battery or drifts.

**Safar** solves this with a mobile-first, accessible **Progressive Web App (PWA)** backed by a **Node.js + Express + MongoDB Atlas** transit engine:
1. **Pick any bus stop, railway station, hospital, college, or landmark across India.**
2. **Board your bus and pocket your phone.**
3. **Receive escalating 5-stage alerts** (**5 km → 3 km → 1 km → 500 m → Arrival**) via Web Audio chimes, vibration patterns, spoken voice announcements in **6 Indian languages**, and browser notifications.

No login or account is required to start tracking.

---

## Key Features

### Pan-India Bus Stop & Landmark Discovery
- **5,580 Real MTC Chennai GTFS Stops & 3,901 Routes**: Seeded directly from official GTFS data into MongoDB Atlas (`2dsphere` geospatial index) with local offline JSON fallback.
- **Pan-India Nearby Bus Stops**: Works in **any Indian city, town, or highway** (tested across Chennai, Madurai, Bengaluru, and beyond). Uses MongoDB `$near` first and seamlessly queries **OpenStreetMap Overpass + Nominatim bounded viewbox** in parallel, caching discovered stops into MongoDB Atlas automatically.
- **Walking Time & Compass Bearing**: Every nearby stop shows Haversine distance, estimated walking minutes, compass direction (`N`, `NE`, `E`, etc.), and one-tap **Set Start** / **Select Stop** actions.
- **1-Transfer Route Finder**: Finds both direct bus routes and smart **1-transfer interchange connections** between stops.

### Smart Hysteresis Alert Engine & Overnight Highway Mode
- **Accuracy-Gated GPS Tracking**: Filters noisy urban GPS spikes with consecutive-reading hysteresis, stationary detection, passed-stop detection, and an optional Battery-Saver polling mode.
- **5-Stage Proximity Escalation**: Separate visual banners, vibration bursts, spoken alerts, and chimes at **5 km**, **3 km**, **1 km**, **500 m**, and **Arrival**.
- **Highway / Overnight Wake-Up Alarm**: Dedicated high-alert continuous wake-up siren mode for sleeping passengers on intercity/night buses.
- **Built-in GPS Simulator**: Test every alert stage safely at home before boarding a real bus.

### Passenger Safety, Accessibility & Multilingual Support
- **6 Indian Languages**: Instant UI & spoken Web Speech (`TTS`) support for **English (`en`)**, **Tamil (`ta` — தமிழ்)**, **Hindi (`hi` — हिन्दी)**, **Telugu (`te` — తెలుగు)**, **Malayalam (`ml` — മലയാളം)**, and **Kannada (`kn` — ಕನ್ನಡ)**.
- **Conductor Helper Card**: Full-screen, high-contrast destination card showing the stop name in English and regional script so you can show the conductor cleanly inside a crowded/noisy bus.
- **1-Tap Family Trip Share**: Generates an instant WhatsApp / Web Share message with your destination stop, remaining distance, and live map link.
- **Crowd-Verified Passenger Exit Tips**: Community tips stored in MongoDB (e.g., *"Get down after the flyover, landmark on left"*) with one-tap upvote (`Helpful`).
- **Live Crowd Bus Radar (Pan-India)**: 1-tap **"I'm On This Bus"** live passenger check-ins (`Seats Available` / `Standing Room` / `Very Crowded`) powered by MongoDB `BusSighting` 15-minute TTL expiry.
- **True Road-Distance ETA (OSRM) & Visual Window Landmarks**: Combines OpenStreetMap road routing with live GPS speed and automatically highlights nearby hospitals, temples, metro stations, colleges & fuel stations within 700 m of your stop.
- **Multimodal Metro + Rail Hubs & Fare Stage Estimator**: Quick city hub explorer across 8 major Indian cities (Bus + Metro + Rail stations), stage-based fare guidance (with Tamil Nadu **Vidiyal Payanam** indicator), 1-tap **Return Trip** swap, Night-Travel Police/Hospital SOS finder, and quick links to **Chennai One** / **CMRL**.
- **Accessibility First**: Senior-friendly **Large Text** mode, **High Contrast** theme, **Reduced Motion** support, and keyboard/screen-reader semantics.

### Interactive Map, Offline PWA & Native Android Bridge
- **Leaflet OpenStreetMap**: Interactive map with tap-to-pin destination lookup, "Find Bus Stops Around This Pin", route polylines, large mobile zoom controls, and offline tile resilience.
- **Installable Offline PWA**: Pre-caches the app shell and transit dataset via `client/public/sw.js` and `manifest.webmanifest`.
- **Capacitor Android Ready**: Configured via `client/capacitor.config.json` and `client/src/services/nativeBridge.js` for foreground-service GPS continuity.

---

## Pan-India Architecture

```mermaid
flowchart LR
    Passenger["Passenger Mobile PWA<br/>(React 18 + Vite + Leaflet)"] -->|"1. Search / Nearby GPS"| API["Express REST API<br/>(/api/v1/*)"]
    API -->|"2. Geospatial $near Query (<150ms)"| Atlas[("MongoDB Atlas<br/>2dsphere Index")]
    API -->|"3. Sparse/New City Fallback"| OSM["OpenStreetMap Live<br/>(Overpass Mirrors + Nominatim Viewbox)"]
    OSM -->|"4. Auto-Cache New Stops"| Atlas
    Passenger -->|"Standalone Offline Fallback"| DirectOSM["Direct OSM + Local GTFS Cache"]
```

### Multi-Language & Data Highlights

| Layer | Technology / Coverage |
| :--- | :--- |
| **Frontend UI** | React 18, Vite 6 (lazy code-split routes), React Router v7, Lucide Icons, Custom CSS Design Tokens |
| **Maps & Geo** | Leaflet 1.9, React-Leaflet 4, Haversine & Compass Bearing utilities, OpenStreetMap Overpass & Nominatim |
| **Backend API** | Node.js ESM, Express 4, Mongoose 8, Helmet 8, CORS, `express-rate-limit` |
| **Database** | MongoDB Atlas (`State`, `City`, `Agency`, `Stop` with `2dsphere`, `Route`, `StopTip` schemas) |
| **Seeded Dataset** | `5,580` MTC Chennai GTFS stops & `3,901` routes + Admin CSV/GTFS importers |
| **Languages** | English, தமிழ் (Tamil), हिन्दी (Hindi), తెలుగు (Telugu), മലയാളം (Malayalam), ಕನ್ನಡ (Kannada) |

---

## Quick Start

### Prerequisites
- **Node.js 18+** and **npm**
- *(Optional)* A **MongoDB Atlas** connection string (the backend and PWA gracefully fall back to the bundled Chennai GTFS JSON + live OpenStreetMap when `MONGODB_URI` is not set)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/guru22cseb37/Safar.git
cd Safar

npm --prefix client install
npm --prefix server install
```

### 2. Configure Backend Environment *(Optional for MongoDB Atlas)*

```bash
cp server/.env.example server/.env
```

Edit `server/.env` and set your `MONGODB_URI`, `CORS_ORIGIN`, and `ADMIN_API_KEY`. Then seed the 5,580 Chennai GTFS stops and 3,901 routes into MongoDB:

```bash
npm --prefix server run seed
```

### 3. Start Both Servers

```bash
# Terminal 1 — Express API Server (http://localhost:5000)
npm --prefix server run dev

# Terminal 2 — Vite React PWA (http://localhost:5173)
npm --prefix client run dev
```

Open **http://localhost:5173** in your browser. Vite proxies `/api/*` requests directly to `http://localhost:5000`.

### 4. Production PWA Build & Preview

```bash
npm --prefix client run build
npm --prefix client run preview
```

---

## Automated Testing

Run the full frontend and backend test suites:

```bash
# Client unit tests (alertEngine, geoUtils, gpsTrackerUtils, storage, PWA, Nominatim)
npm --prefix client test

# Server integration & API tests (Express + Supertest)
npm --prefix server test
```

> **Latest verified results**: `34/34` client tests passing across 10 test files (`vitest`), `7/7` server tests passing in `server/src/app.test.js`, and clean Vite production bundle (`vite build`).

---

## REST API Reference

Base prefix: `/api/v1`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service status, MongoDB connectivity, loaded stop & route counts |
| `GET` | `/cities` | Supported Indian cities and active transit coverage metadata |
| `GET` | `/stops` | Search stops by query, city, or category |
| `GET` | `/stops/nearby` | Pan-India geospatial search (`lat`, `lng`, `radiusMeters`, `limit`) with live OSM fallback |
| `GET` | `/routes` | Direct and 1-transfer bus route lookup |
| `GET` | `/tips` | Fetch passenger exit tips for a stop |
| `POST` | `/tips` | Submit a new crowd-verified stop tip *(rate-limited)* |
| `POST` | `/tips/:id/helpful` | Upvote a helpful passenger tip *(rate-limited)* |
| `GET` | `/sightings` | Live crowd-sourced bus sightings (`routeNumber`, `lat`, `lng`, 15-min TTL) |
| `POST` | `/sightings` | Share live **"I'm On This Bus"** check-in & crowd level *(rate-limited)* |
| `GET` | `/safety/nearby` | Nearest Police Stations & Hospitals around live bus GPS |
| `GET` | `/landmarks/nearby` | Visual **"Look Out the Window"** landmarks within 700 m of destination |
| `POST` | `/admin/stops/import` | Bulk import city stops (`x-api-key` required) |
| `GET` | `/n8n/status` | Automation integration status |
| `POST` | `/n8n/import-stops` | Scheduled GTFS/OSM stop ingestion webhook (`x-api-key` required) |
| `POST` | `/n8n/feedback` | Submit passenger route/stop feedback |

---

## Project Structure

```text
SAFAR/
├── client/                         # React 18 + Vite PWA Frontend
│   ├── capacitor.config.json       # Native Android Capacitor configuration
│   ├── public/
│   │   ├── safar-logo.png          # Brand mark
│   │   ├── manifest.webmanifest    # Installable PWA manifest
│   │   ├── sw.js                   # Offline Service Worker
│   │   ├── icons/                  # 192x192 & 512x512 PWA icons
│   │   └── data/cities/            # Verified MTC Chennai GTFS JSON dataset
│   └── src/
│       ├── components/             # Home, Journey, Map, Layout, DataManager, Onboarding
│       ├── context/                # AppContext (state, GPS, nearby stops, language, theme)
│       ├── data/                   # Multilingual translations (6 languages) & landmarks
│       ├── hooks/                  # useJourneyTracker
│       ├── pages/                  # Home, Search, Journey, Map, Notifications, Saved, Profile, About
│       ├── services/               # alertOutputService, apiClient, locationService, nominatimService, nativeBridge, pwaService, storageService, transitDataService
│       ├── styles/                 # Tokens & high-contrast / large-text accessibility styles
│       └── utils/                  # alertEngine, geoUtils, gpsTrackerUtils
├── server/                         # Node.js + Express + Mongoose REST API
│   └── src/
│       ├── config/                 # Environment validation & MongoDB Atlas connection
│       ├── controllers/            # Transit, Tip, Admin & n8n route handlers
│       ├── middleware/             # Helmet, CORS, rate limiters, API key auth, error handler
│       ├── models/                 # State, City, Agency, Stop (2dsphere), Route, StopTip
│       ├── routes/v1/              # Versioned API router
│       ├── scripts/                # seedChennai.js (GTFS -> MongoDB Atlas importer)
│       └── services/               # Hybrid MongoDB + Overpass/Nominatim Pan-India repository
├── scripts/                        # GTFS parser, city CSV importer & PWA icon generator
└── docs/                           # Architecture, Deployment, Field Testing, Android & City guides
```

---

## Documentation

- [System Architecture](docs/ARCHITECTURE.md) — Data pipeline, hysteresis alert engine & fallback design
- [Deployment Guide](docs/DEPLOYMENT.md) — Vercel + Render + MongoDB Atlas production setup
- [Real-Bus Field Testing Protocol](docs/FIELD_TESTING.md) — On-route GPS & audio alert verification checklist
- [Native Android Architecture](docs/ANDROID_ARCHITECTURE.md) — Capacitor foreground location service design
- [India-Wide City Expansion Guide](docs/CITY_EXPANSION.md) — Adding new state transport GTFS & CSV feeds

---

<div align="center">

Built for safer, stress-free bus travel across India.

</div>
