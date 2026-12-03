import type { Metadata } from "next";
import {
  ArrowUpRight,
  Braces,
  CloudSun,
  Database,
  Gauge,
  Globe2,
  Layers,
  Lock,
  Radio,
  RefreshCw,
  Server,
  ShieldAlert,
  Waves,
} from "lucide-react";
import { Badge } from "@/components/ui/GlassCard";

export const metadata: Metadata = {
  title: "Data & methodology",
  description:
    "How Stratos sources observations, forecasts, air quality and alerts — and what the data can and cannot tell you.",
};

export const dynamic = "force-dynamic";

interface SourceMeta {
  name: string;
  url: string;
  license: string;
  used_for: string;
  requires_key: boolean;
  configured?: boolean;
}

interface MetaResponse {
  sources: SourceMeta[];
  definitions: Record<string, string>;
}

// Same-origin by default; Next proxies /api, /docs and /health to FastAPI.
const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

async function loadMeta(): Promise<MetaResponse | null> {
  try {
    const response = await fetch(`${API_BASE}/api/v1/meta/sources`, { cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()) as MetaResponse;
  } catch {
    return null;
  }
}

const FALLBACK_SOURCES: SourceMeta[] = [
  {
    name: "Open-Meteo",
    url: "https://open-meteo.com/",
    license: "CC BY 4.0",
    used_for: "current analysis, hourly + 7-day forecast, air quality, geocoding, global map fields",
    requires_key: false,
  },
  {
    name: "OpenWeather One Call 3.0",
    url: "https://openweathermap.org/api/one-call-3",
    license: "OpenWeather terms",
    used_for: "official severe-weather alerts and optional high-resolution raster tiles",
    requires_key: true,
  },
  {
    name: "OpenStreetMap Nominatim",
    url: "https://nominatim.openstreetmap.org/",
    license: "ODbL",
    used_for: "reverse geocoding for map clicks",
    requires_key: false,
  },
  {
    name: "OpenFreeMap / OpenStreetMap",
    url: "https://openfreemap.org/",
    license: "Open data",
    used_for: "dark basemap tiles",
    requires_key: false,
  },
];

const ENDPOINTS = [
  { method: "GET", path: "/api/v1/weather?lat=&lon=", note: "Current, 48 hourly points, 8 daily points, AQ, alerts, briefing" },
  { method: "GET", path: "/api/v1/weather/brief?points=", note: "Current conditions for up to 8 saved places" },
  { method: "GET", path: "/api/v1/search?q=", note: "Worldwide geocoding (cities and countries)" },
  { method: "GET", path: "/api/v1/reverse?lat=&lon=", note: "Reverse geocode a map point" },
  { method: "GET", path: "/api/v1/map/field?layer=", note: "Global temperature / rain / cloud / wind field" },
  { method: "GET", path: "/api/v1/map/overlays", note: "Available map layers and raster capability" },
  { method: "GET", path: "/api/v1/saved", note: "Saved locations for the anonymous client id" },
  { method: "POST", path: "/api/v1/saved", note: "Save a location" },
  { method: "DELETE", path: "/api/v1/saved/{id}", note: "Remove a saved location" },
  { method: "GET", path: "/health", note: "Provider + database health" },
];

export default async function AboutPage() {
  const meta = await loadMeta();
  const sources = meta?.sources?.length ? meta.sources : FALLBACK_SOURCES;

  return (
    <div className="space-y-8 pb-4">
      <header className="relative overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-azure/15 via-panel/60 to-violet/10 px-6 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-cyan/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-10 size-72 rounded-full bg-violet/10 blur-3xl" />
        <Badge tone="cyan">Data & methodology</Badge>
        <h1 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-ice sm:text-5xl">
          Transparent by design.
          <span className="text-gradient block">Every number has a source.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-mist/60">
          Stratos combines real global weather APIs with a provenance layer. Observations, forecasts, air quality and
          official alerts are labelled separately — and each card tells you when its data was retrieved.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <a
            href={`${API_BASE}/docs`}
            target="_blank"
            rel="noreferrer"
            className="focus-ring inline-flex items-center gap-2 rounded-xl border border-cyan/25 bg-cyan/10 px-4 py-2 text-xs font-medium text-cyan transition hover:bg-cyan/15"
          >
            <Braces className="size-3.5" /> Open API docs <ArrowUpRight className="size-3" />
          </a>
          <a
            href={`${API_BASE}/api/v1/meta/sources`}
            target="_blank"
            rel="noreferrer"
            className="focus-ring inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-mist transition hover:text-ice"
          >
            <Database className="size-3.5" /> Raw provenance JSON
          </a>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: Radio,
            tone: "text-cyan border-cyan/20 bg-cyan/[0.06]",
            title: "Observation",
            body: "Current conditions are the provider's analysis for the current hour. They are not a physical station thermometer reading, and we say so in the UI.",
          },
          {
            icon: CloudSun,
            tone: "text-violet border-violet/20 bg-violet/[0.06]",
            title: "Forecast",
            body: "Hourly and 7-day values are model predictions. They are never presented as measured observations, and chart labels state the distinction.",
          },
          {
            icon: ShieldAlert,
            tone: "text-amber border-amber/20 bg-amber/[0.06]",
            title: "Official alerts",
            body: "Alerts are shown only when OpenWeather returns an official bulletin. If the feed is unavailable, the app says so instead of inventing a warning.",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="glass rounded-3xl p-5">
              <span className={`flex size-9 items-center justify-center rounded-xl border ${card.tone}`}>
                <Icon className="size-4" />
              </span>
              <h2 className="mt-3 text-sm font-semibold text-ice">{card.title}</h2>
              <p className="mt-1.5 text-[12px] leading-relaxed text-mist/55">{card.body}</p>
            </div>
          );
        })}
      </section>

      <section className="glass overflow-hidden rounded-3xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-5 py-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan/60">Live sources</p>
            <h2 className="text-lg font-semibold text-ice">Where the data comes from</h2>
          </div>
          <span className={`text-[10px] ${meta ? "text-mint/70" : "text-amber/70"}`}>
            {meta ? "Provider status fetched live from the API" : "API unreachable — showing documented defaults"}
          </span>
        </div>
        <div className="divide-y divide-white/[0.05]">
          {sources.map((source) => (
            <div key={source.name} className="grid gap-2 px-5 py-4 sm:grid-cols-[220px_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
              <div>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-ice transition hover:text-cyan"
                >
                  {source.name} <ArrowUpRight className="size-3 text-mist/40" />
                </a>
                <p className="mt-0.5 text-[10px] text-mist/35">{source.license}</p>
              </div>
              <p className="text-[11px] leading-relaxed text-mist/55">{source.used_for}</p>
              <div className="flex items-center gap-2">
                {source.requires_key ? (
                  <Badge tone={source.configured ? "mint" : "amber"}>
                    {source.configured ? "Key configured" : "Optional key"}
                  </Badge>
                ) : (
                  <Badge tone="cyan">Keyless</Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="glass rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <RefreshCw className="size-4 text-cyan" />
            <h2 className="text-sm font-semibold text-ice">Freshness & caching</h2>
          </div>
          <ul className="mt-3 space-y-2.5 text-[12px] leading-relaxed text-mist/55">
            <li className="flex justify-between gap-4 border-b border-white/[0.05] pb-2">
              <span>Current + forecast payload</span>
              <span className="text-ice/70">5 min cache · 10 min auto-refresh</span>
            </li>
            <li className="flex justify-between gap-4 border-b border-white/[0.05] pb-2">
              <span>Air quality</span>
              <span className="text-ice/70">15 min cache</span>
            </li>
            <li className="flex justify-between gap-4 border-b border-white/[0.05] pb-2">
              <span>Global map field</span>
              <span className="text-ice/70">2 h cache · 15° grid</span>
            </li>
            <li className="flex justify-between gap-4">
              <span>AI briefing</span>
              <span className="text-ice/70">30 min cache · regenerable</span>
            </li>
          </ul>
        </div>

        <div className="glass rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <Gauge className="size-4 text-violet" />
            <h2 className="text-sm font-semibold text-ice">Coverage & limits</h2>
          </div>
          <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-mist/55">
            <li className="flex gap-2"><Globe2 className="mt-0.5 size-3.5 shrink-0 text-cyan/60" /> Worldwide city and country search with timezone-aware forecasts.</li>
            <li className="flex gap-2"><Waves className="mt-0.5 size-3.5 shrink-0 text-cyan/60" /> Air quality is modelled (CAMS); remote oceans and some regions may be blank.</li>
            <li className="flex gap-2"><Layers className="mt-0.5 size-3.5 shrink-0 text-cyan/60" /> The map field is a 15° sampled grid, interpolated for display — not a radar image.</li>
            <li className="flex gap-2"><ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-cyan/60" /> Alerts depend on an OpenWeather One Call 3.0 subscription; without it the feed reports &ldquo;not configured&rdquo;.</li>
          </ul>
        </div>
      </section>

      <section className="glass overflow-hidden rounded-3xl">
        <div className="border-b border-white/[0.06] px-5 py-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan/60">REST API</p>
          <h2 className="text-lg font-semibold text-ice">Endpoints used by this app</h2>
        </div>
        <div className="divide-y divide-white/[0.05]">
          {ENDPOINTS.map((endpoint) => (
            <div key={`${endpoint.method}-${endpoint.path}`} className="flex flex-col gap-1 px-5 py-2.5 sm:flex-row sm:items-center sm:gap-4">
              <span
                className={`w-14 shrink-0 rounded-md border px-1.5 py-0.5 text-center font-mono text-[9px] ${
                  endpoint.method === "GET"
                    ? "border-cyan/20 bg-cyan/[0.06] text-cyan"
                    : endpoint.method === "POST"
                      ? "border-mint/20 bg-mint/[0.06] text-mint"
                      : "border-rose/20 bg-rose/[0.06] text-rose"
                }`}
              >
                {endpoint.method}
              </span>
              <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-ice/80">{endpoint.path}</code>
              <span className="text-[10px] text-mist/40">{endpoint.note}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="glass rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <Lock className="size-4 text-mint" />
            <h2 className="text-sm font-semibold text-ice">Security</h2>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-mist/55">
            Provider keys live only in backend environment variables. The browser calls this API, never OpenWeather or
            the language model directly. CORS is restricted to configured origins, requests are rate-limited, and saved
            locations are scoped to an anonymous client id — no account required.
          </p>
        </div>
        <div className="glass rounded-3xl p-5">
          <div className="flex items-center gap-2">
            <Server className="size-4 text-violet" />
            <h2 className="text-sm font-semibold text-ice">Stack</h2>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-mist/55">
            Next.js + TypeScript + Tailwind CSS v4 + Framer Motion on the frontend. FastAPI + Uvicorn for the API.
            PostgreSQL (Supabase) or SQLite for saved locations, via one DATABASE_URL. MapLibre GL for the interactive
            globe and global layers.
          </p>
        </div>
      </section>
    </div>
  );
}
