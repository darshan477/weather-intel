"use client";

import { motion } from "framer-motion";
import { Bookmark, BookmarkCheck, MapPin, RefreshCw } from "lucide-react";
import { useSavedLocations } from "@/components/providers/SavedLocationsProvider";
import { LocalClock } from "@/components/shell/LocalClock";
import { Badge, LiveDot } from "@/components/ui/GlassCard";
import { WeatherBackground } from "@/components/weather/WeatherBackground";
import { WeatherIcon } from "@/components/weather/WeatherIcon";
import { clockLabel, flagEmoji, placeSubtitle, temp, timeAgo } from "@/lib/format";
import type { Place, WeatherResponse } from "@/lib/types";
import { skyFor } from "@/lib/weather";

export function Hero({
  place,
  data,
  refreshing,
  onRefresh,
}: {
  place: Place;
  data: WeatherResponse | null;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { isSaved, toggle } = useSavedLocations();
  const current = data?.current;
  const sky = skyFor(current?.condition, current?.is_day ?? true);
  const saved = isSaved(place);
  const today = data?.daily?.[0];
  const seed = Math.round((place.latitude + 90) * 7 + (place.longitude + 180) * 3);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="noise relative overflow-hidden rounded-[28px] border border-white/10 shadow-[0_50px_120px_-60px_rgba(0,0,0,1)]"
    >
      <WeatherBackground sky={sky} seed={seed} />

      <div className="relative z-10 flex min-h-[390px] flex-col justify-between gap-8 p-5 sm:min-h-[430px] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] text-mist/70">
              <MapPin className="size-3.5 text-cyan/80" />
              <span className="truncate">
                {placeSubtitle(place)}
                {place.country_code ? ` ${flagEmoji(place.country_code)}` : ""}
              </span>
              <span className="hidden text-mist/25 sm:inline">·</span>
              <LocalClock timezone={place.timezone} />
            </div>
            <h1 className="mt-2 truncate text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {place.name}
            </h1>
            <p className="mt-1 text-xs text-mist/55">
              {place.kind === "country" ? "Country centroid" : "Worldwide weather intelligence"} ·{" "}
              {place.latitude.toFixed(2)}°, {place.longitude.toFixed(2)}°
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void toggle(place)}
              aria-label={saved ? `Remove ${place.name} from saved` : `Save ${place.name}`}
              aria-pressed={saved}
              className={`focus-ring flex size-10 items-center justify-center rounded-xl border backdrop-blur-md transition ${
                saved
                  ? "border-cyan/35 bg-cyan/15 text-cyan"
                  : "border-white/12 bg-white/[0.06] text-mist/70 hover:text-ice"
              }`}
            >
              {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh weather data"
              className="focus-ring flex size-10 items-center justify-center rounded-xl border border-white/12 bg-white/[0.06] text-mist/70 backdrop-blur-md transition hover:text-ice"
            >
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-start gap-1">
              <span className="tabular text-[82px] font-light leading-[0.85] tracking-[-0.06em] text-white sm:text-[112px]">
                {current?.temperature != null ? Math.round(current.temperature) : "—"}
              </span>
              <span className="mt-2 text-2xl font-light text-white/70 sm:text-3xl">°C</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/85">
              <span className="font-medium">{current?.condition?.label ?? "Loading conditions"}</span>
              {current?.apparent_temperature != null && (
                <span className="text-white/50">Feels like {temp(current.apparent_temperature)}</span>
              )}
            </div>
            {today && (
              <div className="mt-2 flex items-center gap-3 text-xs text-white/55">
                <span>H {temp(today.temp_max)}</span>
                <span>L {temp(today.temp_min)}</span>
                {today.precipitation_probability_max != null && (
                  <span className="text-cyan/80">{Math.round(today.precipitation_probability_max)}% rain</span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-end gap-3">
            <div className="hidden text-right text-[11px] leading-relaxed text-white/45 sm:block">
              <p>Local time</p>
              <p className="tabular text-sm text-white/75">{clockLabel(current?.time)}</p>
            </div>
            <WeatherIcon
              icon={current?.condition?.icon ?? "partly-cloudy"}
              isDay={current?.is_day ?? true}
              size={148}
              className="drop-shadow-[0_18px_40px_rgba(0,0,0,0.45)] sm:size-[184px]"
              label={current?.condition?.label}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-[11px] text-white/45">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="flex items-center gap-2">
              <LiveDot tone={data?.cache.weather_stale ? "amber" : "mint"} />
              {data?.cache.weather_stale ? "Cached data" : "Live data"}
            </span>
            <span>
              Observation {current?.time ? clockLabel(current.time) : "—"} local
            </span>
            <span>Updated {timeAgo(data?.retrieved_at)}</span>
            <span className="hidden sm:inline">Source: Open-Meteo</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="neutral">Model analysis</Badge>
            <Badge tone="cyan">Not a station reading</Badge>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-abyss/40 to-transparent" />
    </motion.section>
  );
}
