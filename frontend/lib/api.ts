// Empty by default: requests go to the same origin and Next rewrites them to
// the FastAPI backend (see next.config.ts). Set an absolute URL only when the
// API is deployed on a different host.
const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code: string;
  service?: string;

  constructor(message: string, status = 0, code = "request_failed", service?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.service = service;
  }
}

const CLIENT_KEY = "stratos.clientId";

export function getClientId(): string {
  if (typeof window === "undefined") return "server-side-render";
  let id = window.localStorage.getItem(CLIENT_KEY);
  if (!id) {
    const raw =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().replace(/-/g, "")
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    id = `web_${raw}`.slice(0, 60);
    window.localStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        "X-Client-Id": getClientId(),
        ...(init.headers || {}),
      },
      cache: "no-store",
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError(
      "Cannot reach the weather API. Is the FastAPI backend running on port 8000?",
      0,
      "network_error",
    );
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  if (!response.ok) {
    const detail = (body as { detail?: unknown })?.detail;
    let message = `Request failed with HTTP ${response.status}`;
    let code = "request_failed";
    let service: string | undefined;
    if (typeof detail === "string") message = detail;
    else if (detail && typeof detail === "object") {
      const d = detail as { message?: string; code?: string; service?: string };
      message = d.message || message;
      code = d.code || code;
      service = d.service;
    }
    // The Next.js proxy answers 5xx when the FastAPI process is unreachable.
    if (response.status >= 500 && !service) {
      message = "The weather API is not responding. Start the backend (start.bat) and reload.";
      code = "backend_unavailable";
    }
    throw new ApiError(message, response.status, code, service);
  }

  return body as T;
}

export const api = {
  base: API_BASE,

  weather(params: {
    lat: number;
    lon: number;
    name?: string;
    country?: string;
    country_code?: string;
    admin1?: string;
    timezone?: string;
    includeAi?: boolean;
    refresh?: boolean;
  }): Promise<import("./types").WeatherResponse> {
    const search = new URLSearchParams({
      lat: String(params.lat),
      lon: String(params.lon),
      timezone: params.timezone || "auto",
      include_ai: String(params.includeAi !== false),
    });
    if (params.name) search.set("name", params.name);
    if (params.country) search.set("country", params.country);
    if (params.country_code) search.set("country_code", params.country_code);
    if (params.admin1) search.set("admin1", params.admin1);
    if (params.refresh) search.set("refresh", "true");
    return request(`/api/v1/weather?${search}`);
  },

  search(q: string, signal?: AbortSignal): Promise<import("./types").SearchResponse> {
    return request(`/api/v1/search?q=${encodeURIComponent(q)}&limit=8`, { signal });
  },

  reverse(lat: number, lon: number, signal?: AbortSignal): Promise<import("./types").Place> {
    return request(`/api/v1/reverse?lat=${lat}&lon=${lon}`, { signal });
  },

  brief(points: Array<{ latitude: number; longitude: number }>): Promise<{ points: import("./types").BriefPoint[] }> {
    const value = points.map((p) => `${p.latitude},${p.longitude}`).join(";");
    return request(`/api/v1/weather/brief?points=${encodeURIComponent(value)}`);
  },

  saved: {
    list(): Promise<{ locations: import("./types").SavedLocation[] }> {
      return request("/api/v1/saved");
    },
    add(place: import("./types").Place): Promise<import("./types").SavedLocation> {
      return request("/api/v1/saved", {
        method: "POST",
        body: JSON.stringify({
          name: place.name,
          country: place.country ?? null,
          country_code: place.country_code ?? null,
          admin1: place.admin1 ?? null,
          latitude: place.latitude,
          longitude: place.longitude,
          timezone: place.timezone ?? null,
        }),
      });
    },
    remove(id: number): Promise<void> {
      return request(`/api/v1/saved/${id}`, { method: "DELETE" });
    },
  },

  mapField(layer: string, signal?: AbortSignal): Promise<import("./types").MapField> {
    return request(`/api/v1/map/field?layer=${layer}`, { signal });
  },

  overlays(signal?: AbortSignal): Promise<import("./types").OverlaysResponse> {
    return request("/api/v1/map/overlays", { signal });
  },

  metaConfig(): Promise<import("./types").MetaConfig> {
    return request("/api/v1/meta/config");
  },

  health(): Promise<{ status: string }> {
    return request("/health");
  },
};
