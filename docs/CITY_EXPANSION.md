# Safar — India-Wide City Expansion Guide (Phase 12)

Safar is built so adding a new Indian city requires **zero UI code rewrites**.

---

## 1. Target Expansion Cities

| City | State | Status | Agency / Likely Data Source |
| :--- | :--- | :--- | :--- |
| **Chennai** | Tamil Nadu | **Active** | MTC Chennai GTFS (`ungalsoththu/ChennaiGTFS`) |
| **Madurai** | Tamil Nadu | Planned | TNSTC Madurai / OpenStreetMap / GTFS CSV |
| **Coimbatore** | Tamil Nadu | Planned | TNSTC Coimbatore / OpenStreetMap / GTFS CSV |
| **Trichy** | Tamil Nadu | Planned | TNSTC Kumbakonam / OpenStreetMap / GTFS CSV |
| **Bengaluru** | Karnataka | Planned | BMTC GTFS / OpenData |
| **Hyderabad** | Telangana | Planned | TGSRTC / OpenStreetMap |
| **Mumbai** | Maharashtra | Planned | BEST GTFS / Chalo OpenData |
| **Delhi** | Delhi | Planned | DTC / DIMTS Open Transit Data (OTD) |
| **Kochi** | Kerala | Planned | Kochi Open Mobility Network (KMRL / GTFS) |
| **Kolkata** | West Bengal | Planned | WBTC / OpenStreetMap |

---

## 2. How to Add a New City Using the CLI Importer

1. Obtain a verified GTFS `stops.txt` CSV for the city (never invent coordinates or fake routes).
2. Run the reusable city importer script from the repository root:

```bash
node scripts/import-city-csv.mjs \
  --input path/to/stops.txt \
  --city Madurai \
  --state "Tamil Nadu" \
  --code TN \
  --source "TNSTC Madurai Verified Dataset"
```

This generates `client/public/data/cities/madurai.gtfs.json` in Safar's exact schema.

3. Register the city in [transitDataService.js](file:///c:/Users/cguru/Downloads/SAFAR/client/src/services/transitDataService.js) (`status: 'active'`, `datasetUrl: '/data/cities/madurai.gtfs.json'`) or import into MongoDB via `POST /api/v1/admin/stops/import`.
4. For quick browser-only testing without touching files, use the **Admin GTFS Stop Importer** on the `/about` page.
