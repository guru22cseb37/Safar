# Safar Backend (Phase 7)

This directory is reserved for the Node.js + Express.js + MongoDB (Mongoose) backend API planned for **Phase 7**.

Planned modules:
- `src/config/` — Environment & MongoDB Atlas connection
- `src/models/` — State, City, Agency, Route, Stop schemas
- `src/routes/` — Versioned REST endpoints (`/api/v1/...`)
- `src/controllers/` — Request validation & handlers
- `src/middleware/` — Rate limiting, CORS, error handling
- `src/services/` — GTFS/OSM import & optional n8n webhook helpers
- `src/utils/` — Geospatial helpers & loggers

See [ARCHITECTURE.md](../docs/ARCHITECTURE.md) for full details.
