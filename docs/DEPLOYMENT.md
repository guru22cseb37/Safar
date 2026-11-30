# Safar Deployment Guide (Free / Low-Cost Tier Ready)

Safar is architected so the **Frontend**, **Backend**, and **Database** deploy cleanly on free or low-cost tiers without locking you into paid APIs.

---

## 1. Database: MongoDB Atlas (Free M0 Tier)

- **Storage limit**: 512 MB (plenty for tens of thousands of Indian bus stops and routes).
- Create a free M0 cluster on MongoDB Atlas, create a database user, and copy the connection string into `MONGODB_URI`.
- Run the seed script once from `server/`:
  ```bash
  npm run seed
  ```

---

## 2. Backend API: Render (Web Service)

- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `MONGODB_URI=<your-mongodb-atlas-uri>`
  - `CORS_ORIGIN=<your-vercel-frontend-url>`
  - `ADMIN_API_KEY=<strong-random-secret>`
  - `N8N_FEEDBACK_WEBHOOK_URL=<optional-n8n-webhook-url>`
- **Free-Tier Limitation**: Render's free web service spins down after 15 minutes of inactivity (first request after sleep takes ~30–50 seconds). Because Safar's core GPS tracking and alerts run locally in the passenger's browser with a static Chennai GTFS fallback, an active bus journey never fails even while the backend wakes up.

---

## 3. Frontend: Vercel

- **Root Directory**: `client`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_API_BASE_URL=<your-render-url>/api/v1` (optional; app still works offline-first without it)
- **HTTPS Requirement**: Vercel provides automatic HTTPS, which is required by mobile browsers for the Geolocation API (`navigator.geolocation`) and Service Workers.

---

## 4. Optional n8n Automation

Safar never sends live user GPS breadcrumbs to n8n and never triggers phone calls. Optional n8n workflows can:
- Push scheduled GTFS/OSM stop updates to `POST /api/v1/n8n/import-stops` (authenticated with `x-api-key`).
- Receive anonymous stop-data corrections from `POST /api/v1/n8n/feedback`.
