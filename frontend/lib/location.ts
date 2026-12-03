import type { Place } from "./types";

const LAST_KEY = "stratos.lastPlace";

export const POPULAR: Place[] = [
  { name: "New Delhi", country: "India", country_code: "IN", admin1: "Delhi", latitude: 28.6139, longitude: 77.209, timezone: "Asia/Kolkata", kind: "city" },
  { name: "Mumbai", country: "India", country_code: "IN", admin1: "Maharashtra", latitude: 19.076, longitude: 72.8777, timezone: "Asia/Kolkata", kind: "city" },
  { name: "London", country: "United Kingdom", country_code: "GB", admin1: "England", latitude: 51.5072, longitude: -0.1276, timezone: "Europe/London", kind: "city" },
  { name: "New York", country: "United States", country_code: "US", admin1: "New York", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York", kind: "city" },
  { name: "Tokyo", country: "Japan", country_code: "JP", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo", kind: "city" },
  { name: "Paris", country: "France", country_code: "FR", latitude: 48.8566, longitude: 2.3522, timezone: "Europe/Paris", kind: "city" },
  { name: "Dubai", country: "United Arab Emirates", country_code: "AE", latitude: 25.2048, longitude: 55.2708, timezone: "Asia/Dubai", kind: "city" },
  { name: "Singapore", country: "Singapore", country_code: "SG", latitude: 1.3521, longitude: 103.8198, timezone: "Asia/Singapore", kind: "city" },
  { name: "Cape Town", country: "South Africa", country_code: "ZA", latitude: -33.9249, longitude: 18.4241, timezone: "Africa/Johannesburg", kind: "city" },
  { name: "São Paulo", country: "Brazil", country_code: "BR", latitude: -23.5505, longitude: -46.6333, timezone: "America/Sao_Paulo", kind: "city" },
];

const TIMEZONE_CITIES: Array<[string, Place]> = [
  ["Asia/Kolkata", { name: "New Delhi", country: "India", country_code: "IN", admin1: "Delhi", latitude: 28.6139, longitude: 77.209, timezone: "Asia/Kolkata", kind: "city" }],
  ["Asia/Calcutta", { name: "New Delhi", country: "India", country_code: "IN", admin1: "Delhi", latitude: 28.6139, longitude: 77.209, timezone: "Asia/Kolkata", kind: "city" }],
  ["Asia/Karachi", { name: "Karachi", country: "Pakistan", country_code: "PK", latitude: 24.8607, longitude: 67.0011, timezone: "Asia/Karachi", kind: "city" }],
  ["Asia/Dhaka", { name: "Dhaka", country: "Bangladesh", country_code: "BD", latitude: 23.8103, longitude: 90.4125, timezone: "Asia/Dhaka", kind: "city" }],
  ["Asia/Dubai", { name: "Dubai", country: "United Arab Emirates", country_code: "AE", latitude: 25.2048, longitude: 55.2708, timezone: "Asia/Dubai", kind: "city" }],
  ["Asia/Tokyo", { name: "Tokyo", country: "Japan", country_code: "JP", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo", kind: "city" }],
  ["Asia/Shanghai", { name: "Shanghai", country: "China", country_code: "CN", latitude: 31.2304, longitude: 121.4737, timezone: "Asia/Shanghai", kind: "city" }],
  ["Asia/Singapore", { name: "Singapore", country: "Singapore", country_code: "SG", latitude: 1.3521, longitude: 103.8198, timezone: "Asia/Singapore", kind: "city" }],
  ["Asia/Jakarta", { name: "Jakarta", country: "Indonesia", country_code: "ID", latitude: -6.2088, longitude: 106.8456, timezone: "Asia/Jakarta", kind: "city" }],
  ["Asia/Manila", { name: "Manila", country: "Philippines", country_code: "PH", latitude: 14.5995, longitude: 120.9842, timezone: "Asia/Manila", kind: "city" }],
  ["Asia/Bangkok", { name: "Bangkok", country: "Thailand", country_code: "TH", latitude: 13.7563, longitude: 100.5018, timezone: "Asia/Bangkok", kind: "city" }],
  ["Asia/Seoul", { name: "Seoul", country: "South Korea", country_code: "KR", latitude: 37.5665, longitude: 126.978, timezone: "Asia/Seoul", kind: "city" }],
  ["Asia/Riyadh", { name: "Riyadh", country: "Saudi Arabia", country_code: "SA", latitude: 24.7136, longitude: 46.6753, timezone: "Asia/Riyadh", kind: "city" }],
  ["Europe/London", { name: "London", country: "United Kingdom", country_code: "GB", admin1: "England", latitude: 51.5072, longitude: -0.1276, timezone: "Europe/London", kind: "city" }],
  ["Europe/Paris", { name: "Paris", country: "France", country_code: "FR", latitude: 48.8566, longitude: 2.3522, timezone: "Europe/Paris", kind: "city" }],
  ["Europe/Berlin", { name: "Berlin", country: "Germany", country_code: "DE", latitude: 52.52, longitude: 13.405, timezone: "Europe/Berlin", kind: "city" }],
  ["Europe/Madrid", { name: "Madrid", country: "Spain", country_code: "ES", latitude: 40.4168, longitude: -3.7038, timezone: "Europe/Madrid", kind: "city" }],
  ["Europe/Moscow", { name: "Moscow", country: "Russia", country_code: "RU", latitude: 55.7558, longitude: 37.6173, timezone: "Europe/Moscow", kind: "city" }],
  ["Europe/Istanbul", { name: "Istanbul", country: "Türkiye", country_code: "TR", latitude: 41.0082, longitude: 28.9784, timezone: "Europe/Istanbul", kind: "city" }],
  ["America/New_York", { name: "New York", country: "United States", country_code: "US", admin1: "New York", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York", kind: "city" }],
  ["America/Chicago", { name: "Chicago", country: "United States", country_code: "US", admin1: "Illinois", latitude: 41.8781, longitude: -87.6298, timezone: "America/Chicago", kind: "city" }],
  ["America/Denver", { name: "Denver", country: "United States", country_code: "US", admin1: "Colorado", latitude: 39.7392, longitude: -104.9903, timezone: "America/Denver", kind: "city" }],
  ["America/Los_Angeles", { name: "Los Angeles", country: "United States", country_code: "US", admin1: "California", latitude: 34.0522, longitude: -118.2437, timezone: "America/Los_Angeles", kind: "city" }],
  ["America/Toronto", { name: "Toronto", country: "Canada", country_code: "CA", admin1: "Ontario", latitude: 43.6532, longitude: -79.3832, timezone: "America/Toronto", kind: "city" }],
  ["America/Vancouver", { name: "Vancouver", country: "Canada", country_code: "CA", admin1: "British Columbia", latitude: 49.2827, longitude: -123.1207, timezone: "America/Vancouver", kind: "city" }],
  ["America/Sao_Paulo", { name: "São Paulo", country: "Brazil", country_code: "BR", latitude: -23.5505, longitude: -46.6333, timezone: "America/Sao_Paulo", kind: "city" }],
  ["America/Mexico_City", { name: "Mexico City", country: "Mexico", country_code: "MX", latitude: 19.4326, longitude: -99.1332, timezone: "America/Mexico_City", kind: "city" }],
  ["Africa/Lagos", { name: "Lagos", country: "Nigeria", country_code: "NG", latitude: 6.5244, longitude: 3.3792, timezone: "Africa/Lagos", kind: "city" }],
  ["Africa/Johannesburg", { name: "Johannesburg", country: "South Africa", country_code: "ZA", latitude: -26.2041, longitude: 28.0473, timezone: "Africa/Johannesburg", kind: "city" }],
  ["Africa/Cairo", { name: "Cairo", country: "Egypt", country_code: "EG", latitude: 30.0444, longitude: 31.2357, timezone: "Africa/Cairo", kind: "city" }],
  ["Pacific/Auckland", { name: "Auckland", country: "New Zealand", country_code: "NZ", latitude: -36.8509, longitude: 174.7645, timezone: "Pacific/Auckland", kind: "city" }],
];

const FALLBACK: Place = {
  name: "London",
  country: "United Kingdom",
  country_code: "GB",
  admin1: "England",
  latitude: 51.5072,
  longitude: -0.1276,
  timezone: "Europe/London",
  kind: "city",
};

export function defaultPlace(): Place {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const exact = TIMEZONE_CITIES.find(([zone]) => zone === tz);
    if (exact) return exact[1];
    const region = tz?.split("/")[0];
    if (region) {
      const regional = TIMEZONE_CITIES.find(([zone]) => zone.startsWith(`${region}/`));
      if (regional) return regional[1];
    }
  } catch {
    /* ignore */
  }
  return FALLBACK;
}

export function placeFromParams(params: URLSearchParams): Place | null {
  // A missing parameter must not become 0,0 (Number(null) === 0), which would
  // silently send the dashboard to the Gulf of Guinea.
  const latRaw = params.get("lat");
  const lonRaw = params.get("lon");
  if (latRaw === null || lonRaw === null || latRaw.trim() === "" || lonRaw.trim() === "") return null;
  const lat = Number(latRaw);
  const lon = Number(lonRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return null;
  }
  return {
    name: params.get("name") || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
    country: params.get("country"),
    country_code: params.get("cc"),
    admin1: params.get("admin1"),
    latitude: lat,
    longitude: lon,
    timezone: params.get("tz") || undefined,
    kind: (params.get("kind") as Place["kind"]) || "city",
  };
}

export function placeToParams(place: Place): URLSearchParams {
  const params = new URLSearchParams();
  params.set("lat", place.latitude.toFixed(4));
  params.set("lon", place.longitude.toFixed(4));
  params.set("name", place.name);
  if (place.country) params.set("country", place.country);
  if (place.country_code) params.set("cc", place.country_code);
  if (place.admin1) params.set("admin1", place.admin1);
  if (place.timezone) params.set("tz", place.timezone);
  if (place.kind) params.set("kind", place.kind);
  return params;
}

export function rememberPlace(place: Place): void {
  try {
    window.localStorage.setItem(LAST_KEY, JSON.stringify(place));
  } catch {
    /* storage unavailable */
  }
}

export function recallPlace(): Place | null {
  try {
    const raw = window.localStorage.getItem(LAST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Place;
    if (
      typeof parsed.latitude !== "number" ||
      typeof parsed.longitude !== "number" ||
      !Number.isFinite(parsed.latitude) ||
      !Number.isFinite(parsed.longitude) ||
      Math.abs(parsed.latitude) > 90 ||
      Math.abs(parsed.longitude) > 180 ||
      typeof parsed.name !== "string" ||
      !parsed.name.trim()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
