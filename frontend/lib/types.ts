export interface Place {
  name: string;
  country?: string | null;
  country_code?: string | null;
  admin1?: string | null;
  latitude: number;
  longitude: number;
  timezone?: string | null;
  kind?: "city" | "country" | "point";
  population?: number | null;
  feature_code?: string | null;
}

export interface Condition {
  code: number | null;
  label: string;
  icon: string;
  group: "clear" | "cloud" | "rain" | "snow" | "storm" | "fog" | "unknown";
}

export interface CurrentConditions {
  time: string | null;
  temperature: number | null;
  apparent_temperature: number | null;
  humidity: number | null;
  dew_point: number | null;
  pressure: number | null;
  surface_pressure: number | null;
  precipitation: number | null;
  rain: number | null;
  showers: number | null;
  snowfall: number | null;
  cloud_cover: number | null;
  wind_speed: number | null;
  wind_direction: number | null;
  wind_compass: string | null;
  wind_gusts: number | null;
  uv_index: number | null;
  is_day: boolean;
  weather_code: number | null;
  condition: Condition;
}

export interface HourPoint {
  time: string;
  temperature: number | null;
  apparent_temperature: number | null;
  humidity: number | null;
  dew_point: number | null;
  precipitation_probability: number | null;
  precipitation: number | null;
  weather_code: number | null;
  condition: Condition;
  cloud_cover: number | null;
  visibility: number | null;
  wind_speed: number | null;
  wind_direction: number | null;
  wind_gusts: number | null;
  uv_index: number | null;
  is_day: boolean;
}

export interface DayPoint {
  date: string;
  weather_code: number | null;
  condition: Condition;
  temp_max: number | null;
  temp_min: number | null;
  apparent_max: number | null;
  apparent_min: number | null;
  sunrise: string | null;
  sunset: string | null;
  daylight_seconds: number | null;
  uv_index_max: number | null;
  precipitation_sum: number | null;
  rain_sum: number | null;
  snowfall_sum: number | null;
  precipitation_hours: number | null;
  precipitation_probability_max: number | null;
  wind_speed_max: number | null;
  wind_gusts_max: number | null;
  wind_direction_dominant: number | null;
}

export interface AirQuality {
  time: string | null;
  european_aqi: number | null;
  us_aqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  carbon_monoxide: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  ozone: number | null;
  category: { label: string; level: number; color: string };
  us_category: { label: string; level: number; color: string };
  hourly: Array<{ time: string; pm2_5: number | null; pm10: number | null; european_aqi: number | null }>;
  stale?: boolean;
}

export interface WeatherAlert {
  id: string;
  event: string;
  sender: string | null;
  start: number | null;
  end: number | null;
  description: string | null;
  tags: string[];
  severity: "extreme" | "severe" | "moderate" | "minor" | "unknown";
}

export interface AlertsPayload {
  alerts: WeatherAlert[];
  status: "ok" | "none" | "not_configured" | "subscription_required" | "rate_limited" | "unavailable";
  provider: string;
  detail: string | null;
  retrieved_at: string;
  stale?: boolean;
}

export interface WeatherSummary {
  text: string;
  generator: "llm" | "data-narrative" | "data-narrative-fallback";
  model: string | null;
  generated_at: string | null;
  note: string;
  stale?: boolean;
}

export interface Source {
  name: string;
  kind: string;
  url: string;
  retrieved_at: string | null;
  detail: string | null;
}

export interface WeatherResponse {
  location: {
    name: string;
    country: string | null;
    country_code: string | null;
    admin1: string | null;
    latitude: number;
    longitude: number;
    timezone: string | null;
    timezone_abbreviation: string | null;
    elevation: number | null;
    utc_offset_seconds: number | null;
  };
  current: CurrentConditions;
  hourly: HourPoint[];
  daily: DayPoint[];
  air_quality: AirQuality | null;
  alerts: AlertsPayload;
  summary: WeatherSummary | null;
  units: Record<string, string>;
  observation_time: string | null;
  forecast_start: string | null;
  retrieved_at: string;
  sources: Source[];
  cache: { weather_stale: boolean; air_stale: boolean | null; alerts_stale: boolean | null };
  data_policy: Record<string, string>;
}

export interface SearchResponse {
  query: string;
  count: number;
  results: Place[];
  source: string;
}

export interface SavedLocation extends Place {
  id: number;
  created_at: string | null;
}

export interface BriefPoint {
  latitude: number;
  longitude: number;
  temperature: number | null;
  apparent_temperature: number | null;
  weather_code: number | null;
  condition: Condition;
  is_day: boolean;
  precipitation: number | null;
  wind_speed: number | null;
  time: string | null;
}

export interface MapField {
  layer: "temperature" | "precipitation" | "clouds" | "wind";
  label: string;
  unit: string;
  generated_at: string;
  grid: {
    lat_start: number;
    lat_step: number;
    lat_count: number;
    lon_start: number;
    lon_step: number;
    lon_count: number;
  };
  values: Array<Array<number | null>>;
  direction: Array<Array<number | null>> | null;
  min: number | null;
  max: number | null;
  resolution_degrees: number;
  source: { name: string; model: string; kind: string; url: string };
  stale?: boolean;
}

export interface OverlaysResponse {
  vector_fields: Array<{
    id: string;
    label: string;
    unit: string;
    source: string;
    resolution_degrees: number;
    kind: string;
  }>;
  raster_tiles: {
    available: boolean;
    provider: string;
    layers: string[];
    note: string | null;
  };
}

export interface MetaConfig {
  api_version: string;
  features: { alerts: boolean; raster_tiles: boolean; llm_summary: boolean };
  time: string;
}
