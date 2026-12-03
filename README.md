# Weather Intelligence

A worldwide weather intelligence dashboard: live current analysis, hourly and 7-day forecasts,
air quality, official alerts, a global interactive map with model fields, saved locations and a
data-grounded briefing — built on **real API data only**. No mock temperatures, no placeholder
cities, no fabricated alerts.

| | |
|---|---|
| **Frontend** | Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Framer Motion · MapLibre GL |
| **Backend** | Python 3.11+ · FastAPI · Uvicorn · SQLAlchemy (async) |
| **Data** | Open-Meteo (forecast, CAMS air quality, geocoding) · OpenStreetMap Nominatim (reverse geocoding) · OpenWeather (optional official alerts + hi-res tiles) |
| **Database** | SQLite for zero-config local use · PostgreSQL / Supabase in production |
| **Local URL** | Everything at `http://localhost:3000` — app, API (`/api/v1`), health (`/health`) and docs (`/docs`) |
| **Internal** | FastAPI runs on `:8000`; Next.js proxies it, so you never need a second URL |

---

## Quick start (Windows)

Double-click **`start.bat`**, or from PowerShell:

```powershell
cd "$HOME\OneDrive\Documents\Default Project\weather-intel"
.\start.ps1
```

The script creates the Python virtual environment and installs frontend dependencies on first
run, starts both servers as detached processes, and waits until they answer. The app and the API live on a single origin. Open:

- Dashboard — <http://localhost:3000>
- Weather map — <http://localhost:3000/map>
- Data & sources — <http://localhost:3000/about>
- Interactive API docs — <http://localhost:3000/docs>
- Health — <http://localhost:3000/health>

The backend still listens on `127.0.0.1:8000`, but only the Next.js server talks to it:
`/api/v1/*`, `/health`, `/docs`, `/redoc` and `/openapi.json` are proxied, so the browser
uses one origin and no CORS configuration is involved.

Stop everything with `.\stop.ps1`, or double-click **`stop.bat`**. Both scripts accept no
arguments and work from any directory, because they resolve paths relative to themselves.

Beyond the app itself, the same origin also serves `/robots.txt`, `/sitemap.xml`,
`/manifest.webmanifest` and a generated 1200×630 social image at `/opengraph-image`.

### Manual start (any OS)

```bash
# terminal 1 — backend
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate      macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # optional: add keys
uvicorn app.main:app --host 127.0.0.1 --port 8000

# terminal 2 — frontend
cd frontend
npm install                     # postinstall copies the MapLibre worker
cp .env.local.example .env.local
npm run dev                     # http://localhost:3000
```

No API key is required: Open-Meteo and Nominatim are open services.

---

## What it does

**Dashboard (`/`)**
- Current conditions for any city on Earth, with a clear "model analysis, not a station reading" label.
- Hourly forecast chart (24h temperature + precipitation probability) and a 7-day outlook, visually separated from the current observation.
- Humidity, wind, gusts, pressure, UV, visibility, cloud cover, sunrise/sunset and daylight.
- Air quality (European + US AQI, PM2.5, PM10, O₃, NO₂, SO₂, CO) from CAMS.
- Severe-weather banner — official OpenWeather alerts when configured, otherwise an explicit "not configured" state.
- Data-grounded briefing, labelled with its generator (`llm` or `data-narrative`).
- Provenance card with source links, retrieval timestamps and cache status.
- Auto-refresh every 5 minutes, manual refresh, loading skeletons and typed error states.

**Map (`/map`)**
- MapLibre GL basemap (OpenFreeMap / OpenStreetMap) with a WebGL canvas.
- Global model fields on a 15° grid for **temperature, precipitation, cloud cover and wind**, with an interpolated overlay and legend.
- Animated wind particle layer.
- Click-to-inspect anywhere: reverse geocoding + live conditions for that point, with a jump to the full forecast.
- Optional high-resolution OpenWeather raster tiles when a key is configured.

**Search & saved locations**
- Worldwide city/country search (Open-Meteo geocoding), keyboard accessible (⌘K / Ctrl+K).
- URL-driven location state — every view is shareable.
- Saved places persisted in the database per anonymous client id (no account needed), mirrored to localStorage for offline display.

**Data & sources (`/about`)**
- Provider list, methodology, caching policy and security notes.

---

## API

Everything is reachable from the app origin (`http://localhost:3000`); the FastAPI process
listens on `:8000` internally.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Service + database + provider status |
| `GET` | `/api/v1/weather?lat=&lon=` | Current, hourly, daily, air quality, alerts, briefing, provenance |
| `GET` | `/api/v1/weather/brief?points=lat,lon;lat,lon` | Lightweight multi-point summary (max 8) |
| `GET` | `/api/v1/search?q=` | Worldwide place search |
| `GET` | `/api/v1/reverse?lat=&lon=` | Reverse geocoding |
| `GET` | `/api/v1/map/field?layer=temperature` | Interpolated global field (`temperature`, `precipitation`, `cloud_cover`, `wind_speed`) |
| `GET` | `/api/v1/map/overlays` | Availability of optional raster overlays |
| `GET` | `/api/v1/map/tiles/{layer}/{z}/{x}/{y}.png` | Optional OpenWeather tile proxy |
| `GET` | `/api/v1/saved` | Saved locations for the caller's `X-Client-Id` |
| `POST` | `/api/v1/saved` | Save a location |
| `DELETE` | `/api/v1/saved/{id}` | Remove a saved location |
| `GET` | `/api/v1/meta/sources` | Provider catalogue, licences and attribution |
| `GET` | `/api/v1/meta/config` | Non-secret runtime configuration |

Example:

```bash
curl "http://localhost:3000/api/v1/weather?lat=51.5072&lon=-0.1276&name=London&country=United%20Kingdom&country_code=GB"
```

Every weather response carries `retrieved_at`, `observation_time`, `sources[]`, `cache` and a
`data_policy` block describing what is observed versus forecast.

---

## Configuration

Copy the example files and edit them. **Never commit `.env`.**

`backend/.env`

| Variable | Default | Notes |
|---|---|---|
| `ENVIRONMENT` | `development` | `production` tightens logging/CORS behaviour |
| `FRONTEND_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated CORS origins |
| `DATABASE_URL` | `sqlite+aiosqlite:///./weather_intel.db` | Set a Supabase PostgreSQL URL in production |
| `OPENWEATHER_API_KEY` | empty | Optional: One Call 3.0 alerts and hi-res tiles |
| `LLM_API_KEY` | empty | Optional: OpenAI-compatible briefing model |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | Any OpenAI-compatible endpoint |
| `LLM_MODEL` | `gpt-4o-mini` | Model name |
| `WEATHER_CACHE_TTL` | `300` | Seconds |
| `AIR_CACHE_TTL` | `900` | Seconds |
| `FIELD_CACHE_TTL` | `7200` | Seconds |
| `SUMMARY_CACHE_TTL` | `1800` | Seconds |
| `RATE_LIMIT_PER_MINUTE` | `180` | Per client IP |

`frontend/.env.local`

| Variable | Default | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | empty | Empty means same origin (recommended). Set only if the API is on another host |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical site URL |
| `BACKEND_URL` | `http://127.0.0.1:8000` | Server-side proxy target for `/api`, `/docs`, `/health` |

Secrets stay server-side: the browser only ever talks to the FastAPI backend.

### Supabase / PostgreSQL

1. Create a Supabase project and copy the pooled connection string.
2. Set `DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require`.
3. Start the backend — tables are created automatically at startup.

The URL is normalised to `postgresql+asyncpg://` and `sslmode` is translated for asyncpg.

### Deploying

- **Frontend** → Vercel: set `BACKEND_URL` to the deployed API URL (server-side proxy target) and leave `NEXT_PUBLIC_API_URL` empty so the browser stays on one origin. The CORS config also allows `*.vercel.app` origins.
- **Backend** → Render / Railway / Fly.io: set the env vars above, run `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
- **Database** → Supabase Postgres.

#### Docker

`backend/Dockerfile` builds a slim, non-root image with a `/health` health check:

```bash
docker build -t weather-intel-api ./backend
docker run --rm -p 8000:8000 --env-file backend/.env weather-intel-api
```

#### Render blueprint

`render.yaml` describes the backend as a free Docker web service with `/health` as the health
check. Create a Blueprint from the repo in Render, then fill in the `sync: false` secrets
(`DATABASE_URL`, `FRONTEND_ORIGINS`, optional provider keys) in the dashboard.

#### Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request:

- backend unit tests (`pytest tests/test_units.py`)
- frontend type check (`npm run lint`) and production build (`npm run build`)

The live-provider integration tests are deliberately excluded from the default run so an
upstream outage can never block a merge; trigger them manually with **Run workflow**.

---

## Site metadata

| Path | Purpose |
|---|---|
| `/robots.txt` | Crawl rules and sitemap pointer |
| `/sitemap.xml` | Dashboard, map and data pages |
| `/manifest.webmanifest` | Installable PWA metadata and theme colours |
| `/opengraph-image` | Generated 1200×630 PNG for social previews |
| `/icon.svg` | App icon |

The canonical origin comes from `NEXT_PUBLIC_SITE_URL`; it defaults to `http://localhost:3000`.

## Error handling

- `app/not-found.tsx` — branded 404 with links back into the app.
- `app/error.tsx` — recoverable runtime error with a retry action and the Next.js digest.
- `app/global-error.tsx` — minimal fatal-error screen that renders without the app shell.
- `app/loading.tsx` — skeleton that matches the dashboard layout during navigation.

If the FastAPI process is unreachable, the API client replaces the raw proxy failure with a
plain-language message telling you to start the backend.

---

## Testing

```bash
# Backend: unit + live integration (Open-Meteo, CAMS, Nominatim, DB round trip)
cd backend
.venv\Scripts\python.exe -m pytest -q

# Frontend type check
cd frontend
npm run lint

# Production build
npm run build

# Browser end-to-end against the running stack
.\verify.ps1                       # from the repo root, starts anything missing
npx playwright test                # or run directly when both servers are up
```

The Playwright suite drives real browsers against the real stack and real upstream APIs
(no request mocking). It covers live dashboard rendering, worldwide search, saved locations,
refresh, the map with all four layers plus click-to-inspect, source documentation and
responsive navigation, on desktop and a Pixel 7 viewport.

---

## Project layout

```
weather-intel/
├─ backend/
│  ├─ app/
│  │  ├─ main.py              FastAPI factory, middleware, CORS, errors
│  │  ├─ config.py            env settings + PostgreSQL URL normalisation
│  │  ├─ db.py                async SQLAlchemy, saved locations
│  │  ├─ cache.py             TTL cache with stale-while-revalidate
│  │  ├─ http_client.py       shared httpx client, typed upstream errors
│  │  ├─ schemas.py           API models
│  │  ├─ routers/             weather, search, map, saved, meta
│  │  └─ services/            open_meteo, openweather, summary, geo
│  ├─ tests/                  unit + live integration tests
│  └─ requirements.txt
├─ frontend/
│  ├─ app/                    layout, dashboard, map, about, error/404/loading, metadata
│  ├─ components/             shell, search, weather cards, map, UI primitives
│  ├─ lib/                    typed API client, hooks, formatting, scales
│  ├─ e2e/                    Playwright specs
│  └─ scripts/                MapLibre worker copy
├─ backend/Dockerfile         Production image for the API
├─ render.yaml                Render blueprint (backend web service)
├─ .github/workflows/ci.yml   Tests + typecheck + build on push/PR
├─ start.ps1 / stop.ps1 / verify.ps1
├─ start.bat / stop.bat       Double-click wrappers (bypass script policy)
└─ README.md
```

---

## Design notes

- Dark glassmorphism with atmospheric gradients that react to the current condition and day/night.
- Framer Motion for entrance, hover and layout transitions; motion respects reduced-motion preferences.
- Responsive from a 360 px phone to an ultrawide desktop: collapsible sidebar, bottom navigation and a mobile search sheet.
- Accessibility: labelled controls, focus rings, `aria-live` status regions, keyboard-operable dialogs and chart descriptions.

## Data honesty

- Current values are a **model analysis for the current hour** from Open-Meteo's best-match blend, not a physical station thermometer. The UI says so on the hero, the provenance card and in the API's `data_policy`.
- Forecast values are labelled as forecasts and never merged into "current".
- Alerts are only shown when a real provider returns them; without an OpenWeather key the UI states that the alert provider is not configured.
- The briefing is either a real LLM completion (when `LLM_API_KEY` is set) or a deterministic narrative generated from the same live payload — the response names which one.
- Every payload exposes source names, links and retrieval timestamps.

## Attribution

- Weather, air quality and geocoding: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) and [CAMS](https://atmosphere.copernicus.eu/).
- Basemap: [OpenFreeMap](https://openfreemap.org/) and © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Optional alerts and tiles: [OpenWeather](https://openweathermap.org/).

## Licence

Source code released under the MIT Licence. Weather data remains subject to the providers' terms.
