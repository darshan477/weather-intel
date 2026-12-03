import type { Condition } from "./types";

export interface SkyTheme {
  from: string;
  via: string;
  to: string;
  accent: string;
  glow: string;
  particles: "rain" | "snow" | "storm" | "none";
  stars: boolean;
  haze: boolean;
}

const SKIES: Record<string, { day: SkyTheme; night: SkyTheme }> = {
  clear: {
    day: {
      from: "#062a5c",
      via: "#0b4a8f",
      to: "#071223",
      accent: "#8fdcff",
      glow: "rgba(88, 187, 255, 0.38)",
      particles: "none",
      stars: false,
      haze: false,
    },
    night: {
      from: "#03081a",
      via: "#0a1638",
      to: "#04060f",
      accent: "#a9c1ff",
      glow: "rgba(108, 132, 255, 0.26)",
      particles: "none",
      stars: true,
      haze: false,
    },
  },
  cloud: {
    day: {
      from: "#1a2b3f",
      via: "#27394d",
      to: "#080d16",
      accent: "#bcd2e8",
      glow: "rgba(150, 180, 210, 0.22)",
      particles: "none",
      stars: false,
      haze: true,
    },
    night: {
      from: "#0a111e",
      via: "#141f31",
      to: "#05070e",
      accent: "#9fb4cf",
      glow: "rgba(120, 150, 190, 0.18)",
      particles: "none",
      stars: false,
      haze: true,
    },
  },
  rain: {
    day: {
      from: "#071b2c",
      via: "#0d3247",
      to: "#050b13",
      accent: "#7cd8ff",
      glow: "rgba(64, 174, 220, 0.3)",
      particles: "rain",
      stars: false,
      haze: true,
    },
    night: {
      from: "#040d18",
      via: "#082030",
      to: "#03060d",
      accent: "#66c6f0",
      glow: "rgba(48, 140, 190, 0.26)",
      particles: "rain",
      stars: false,
      haze: true,
    },
  },
  storm: {
    day: {
      from: "#0a1024",
      via: "#231a44",
      to: "#06070f",
      accent: "#c3b4ff",
      glow: "rgba(139, 124, 255, 0.34)",
      particles: "storm",
      stars: false,
      haze: true,
    },
    night: {
      from: "#070a1a",
      via: "#1b1338",
      to: "#04050c",
      accent: "#b7a5ff",
      glow: "rgba(120, 100, 255, 0.3)",
      particles: "storm",
      stars: false,
      haze: true,
    },
  },
  snow: {
    day: {
      from: "#152536",
      via: "#2a3d54",
      to: "#0a111c",
      accent: "#dcecff",
      glow: "rgba(190, 220, 255, 0.26)",
      particles: "snow",
      stars: false,
      haze: true,
    },
    night: {
      from: "#0a1424",
      via: "#1a2a40",
      to: "#050a12",
      accent: "#cfe4ff",
      glow: "rgba(160, 200, 255, 0.22)",
      particles: "snow",
      stars: false,
      haze: true,
    },
  },
  fog: {
    day: {
      from: "#1b2530",
      via: "#2a3644",
      to: "#0a0e15",
      accent: "#c8d5e4",
      glow: "rgba(170, 190, 210, 0.2)",
      particles: "none",
      stars: false,
      haze: true,
    },
    night: {
      from: "#0c121b",
      via: "#18202c",
      to: "#05080d",
      accent: "#b9c8db",
      glow: "rgba(140, 160, 185, 0.16)",
      particles: "none",
      stars: false,
      haze: true,
    },
  },
  unknown: {
    day: {
      from: "#0a1628",
      via: "#122a45",
      to: "#050a12",
      accent: "#9fc3e8",
      glow: "rgba(110, 160, 210, 0.22)",
      particles: "none",
      stars: false,
      haze: true,
    },
    night: {
      from: "#050a14",
      via: "#0b1728",
      to: "#03060c",
      accent: "#9fb4cf",
      glow: "rgba(90, 130, 180, 0.18)",
      particles: "none",
      stars: false,
      haze: true,
    },
  },
};

export function skyFor(condition: Condition | undefined, isDay = true): SkyTheme {
  const group = condition?.group ?? "unknown";
  const entry = SKIES[group] ?? SKIES.unknown;
  return isDay ? entry.day : entry.night;
}

export const UV_COLORS = ["#64748b", "#22c55e", "#eab308", "#f97316", "#ef4444", "#a855f7"];
export const AQI_COLORS = ["#64748b", "#22c55e", "#eab308", "#f97316", "#ef4444", "#a855f7", "#7f1d1d"];

export function uvColor(value: number | null): string {
  if (value == null) return UV_COLORS[0];
  if (value < 3) return UV_COLORS[1];
  if (value < 6) return UV_COLORS[2];
  if (value < 8) return UV_COLORS[3];
  if (value < 11) return UV_COLORS[4];
  return UV_COLORS[5];
}

export function uvLabel(value: number | null): string {
  if (value == null) return "Unavailable";
  if (value < 3) return "Low";
  if (value < 6) return "Moderate";
  if (value < 8) return "High";
  if (value < 11) return "Very high";
  return "Extreme";
}

export function humidityLabel(value: number | null): string {
  if (value == null) return "—";
  if (value < 30) return "Dry";
  if (value < 60) return "Comfortable";
  if (value < 80) return "Humid";
  return "Very humid";
}

export function pressureLabel(value: number | null): string {
  if (value == null) return "—";
  if (value < 1000) return "Low — unsettled";
  if (value < 1013) return "Slightly low";
  if (value < 1022) return "Steady";
  return "High — settled";
}

export function visibilityLabel(meters: number | null): string {
  if (meters == null) return "—";
  const km = meters / 1000;
  if (km < 1) return "Very poor";
  if (km < 4) return "Poor";
  if (km < 10) return "Moderate";
  if (km < 20) return "Good";
  return "Excellent";
}

export function beaufort(kmh: number | null): { level: number; label: string } {
  if (kmh == null) return { level: 0, label: "Calm" };
  const bands: Array<[number, string]> = [
    [1, "Calm"],
    [5, "Light air"],
    [11, "Light breeze"],
    [19, "Gentle breeze"],
    [28, "Moderate breeze"],
    [38, "Fresh breeze"],
    [49, "Strong breeze"],
    [61, "Near gale"],
    [74, "Gale"],
    [88, "Strong gale"],
    [102, "Storm"],
    [117, "Violent storm"],
    [999, "Hurricane force"],
  ];
  for (let i = 0; i < bands.length; i++) {
    if (kmh <= bands[i][0]) return { level: i, label: bands[i][1] };
  }
  return { level: 12, label: "Hurricane force" };
}

// ---------------------------------------------------------------------------
// Map colour scales
// ---------------------------------------------------------------------------

export type Stop = [number, string];

export const MAP_SCALES: Record<string, { stops: Stop[]; unit: string; label: string; decimals: number }> = {
  temperature: {
    unit: "°C",
    label: "Temperature",
    decimals: 0,
    stops: [
      [-40, "#4c2a86"],
      [-20, "#2f56c8"],
      [-10, "#3f8fe0"],
      [0, "#37c8e8"],
      [10, "#34e5c4"],
      [20, "#f2e36b"],
      [30, "#ff9d4d"],
      [40, "#ff4d6d"],
    ],
  },
  precipitation: {
    unit: "mm/h",
    label: "Precipitation",
    decimals: 1,
    stops: [
      [0, "#0b2b4a"],
      [0.2, "#1f6fb2"],
      [1, "#37c8e8"],
      [3, "#4f8cff"],
      [8, "#8b5cf6"],
      [15, "#ff5f7a"],
    ],
  },
  clouds: {
    unit: "%",
    label: "Cloud cover",
    decimals: 0,
    stops: [
      [0, "#0a1220"],
      [25, "#1d2c45"],
      [50, "#43536e"],
      [75, "#8ea3bd"],
      [100, "#e8f1ff"],
    ],
  },
  wind: {
    unit: "km/h",
    label: "Wind speed",
    decimals: 0,
    stops: [
      [0, "#0d2233"],
      [10, "#1f8fa8"],
      [20, "#34e5c4"],
      [35, "#f2e36b"],
      [55, "#ff9d4d"],
      [80, "#ff4d6d"],
    ],
  },
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

export function colorAt(stops: Stop[], value: number, alpha = 1): string {
  if (!Number.isFinite(value)) return `rgba(20, 30, 48, ${alpha})`;
  if (value <= stops[0][0]) {
    const [r, g, b] = hexToRgb(stops[0][1]);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  for (let i = 0; i < stops.length - 1; i++) {
    const [v0, c0] = stops[i];
    const [v1, c1] = stops[i + 1];
    if (value <= v1) {
      const t = (value - v0) / (v1 - v0);
      const a = hexToRgb(c0);
      const b = hexToRgb(c1);
      const mix = a.map((channel, index) => Math.round(channel + (b[index] - channel) * t));
      return `rgba(${mix[0]}, ${mix[1]}, ${mix[2]}, ${alpha})`;
    }
  }
  const [r, g, b] = hexToRgb(stops[stops.length - 1][1]);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function gradientCss(stops: Stop[]): string {
  const values = stops.map(([v]) => v);
  const min = values[0];
  const max = values[values.length - 1];
  const parts = stops.map(([v, color]) => `${color} ${((v - min) / (max - min)) * 100}%`);
  return `linear-gradient(90deg, ${parts.join(", ")})`;
}

export function scaleBounds(layer: string, dataMin: number | null, dataMax: number | null): [number, number] {
  const scale = MAP_SCALES[layer];
  if (!scale) return [0, 1];
  const lo = scale.stops[0][0];
  const hi = scale.stops[scale.stops.length - 1][0];
  return [Math.max(lo, dataMin ?? lo), Math.min(hi, dataMax ?? hi)];
}
