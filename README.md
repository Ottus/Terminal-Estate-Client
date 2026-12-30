# Terminal Estate Client

Responsive, air-gap-ready **React 19 + Vite 6 + TypeScript 5** operations console for [`Terminal-Estate-API`](https://github.com/Ottus/Terminal-Estate-API).

> **Disclaimer:** Displays 100% synthetic data from the companion API. Zero external CDNs, Google Fonts, or internet map tiles. Not certified or legally "CBN-compliant."

---

## Features & Security Posture
- **In-memory `RS256` auth:** access tokens live strictly in React state (never `localStorage`, `sessionStorage`, or URL query strings). Sign-in and sign-out clear the TanStack Query cache.
- **Header-authenticated live SSE:** `src/api/useTelemetryStream.ts` uses `fetch` + `ReadableStream` (not browser `EventSource`) so JWTs never leak into URLs or reverse-proxy logs, with a 30 s polling fallback.
- **Bearer-authenticated exports:** Compliance CSV/JSON downloads fetch blobs with `Authorization: Bearer` headers (`nosniff`, server-side formula neutralization).
- **4 responsive views** (desktop tables + mobile cards):
  1. **Overview:** branch/region/enterprise KPI cards, 5 filters + swapped/historical toggle, pagination, SSE status pill.
  2. **Terminal Detail:** pure offline SVG `70 m` / `55 m` geofence radar, hysteresis counters, orthogonal `NIBSS` / `UPSL` health cards, `TID` swap history, and mocked remote action returning `501 PENDING_OEM_SDK`.
  3. **Electronic Journals:** `₦75,000` attempted vs. `₦72,000` approved / `₦3,000` declined discrepancy view (`2026-12-27`), hot + archive table, RBAC-gated **Archive Day**, **Verify SHA-256 Integrity** surfacing the rogue-DBA trust boundary, and missing journal days (`SN-ING-0004`).
  4. **Compliance Exports:** `GEO_BREACH`, `PTSA_DEGRADED`, `MISSING_JOURNALS`, and `ARCHIVE_MANIFESTS` (`403` for `BRANCH_OPS`).

---

## Replicate Locally

### Prerequisites
- **Node.js 22+** and `npm`
- Running instance of [`Terminal-Estate-API`](https://github.com/Ottus/Terminal-Estate-API) on `http://127.0.0.1:8080`

### 1. Install Dependencies
```bash
git clone https://github.com/Ottus/Terminal-Estate-Client.git
cd Terminal-Estate-Client
npm ci
```

### 2. Run Dev Server (Proxies `/api` → `http://127.0.0.1:8080`)
```bash
npm run dev
```
Open `http://127.0.0.1:5173`. Register a synthetic `BRANCH_OPS` operator (`LAG-IKEJA-01`, `SW`) or sign in with an `ADMIN` account promoted in the API's PostgreSQL database (see `Terminal-Estate-API` README).

*(To target a different API host/port, update `server.proxy['/api'].target` in `vite.config.ts`.)*

### 3. Run Unit Tests & Production Build
```bash
npm test       # Vitest pure helper suite (formatNaira, parseSseChunk, projectRadarPoint)
npm run build  # Strict tsc -b && vite build -> dist/
```

Latest verified result: **Vitest 9/9 passed**, **`tsc -b` 0 errors**, **Vite `v6.4.6`** (`1,636` modules, `332.76 kB` JS / `gzip 97.54 kB`, `25.16 kB` CSS / `gzip 5.50 kB`).

### 4. Container Build (nginx Unprivileged)
```bash
docker build -t terminal-estate-client:local .
```
Note: `nginx.conf` proxies `/api/` to `http://backend:8080` (with `proxy_buffering off` and `access_log off`) assuming a Compose network where the API service is named `backend`. Adjust `proxy_pass` in `nginx.conf` when deploying standalone.
