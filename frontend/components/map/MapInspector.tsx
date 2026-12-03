"use client";

import { ArrowRight, Loader2, MapPin, X } from "lucide-react";
import { WeatherIcon } from "@/components/weather/WeatherIcon";
import { clockLabel, flagEmoji, percent, placeSubtitle, pressure, temp, wind } from "@/lib/format";
import type { Place, WeatherResponse } from "@/lib/types";

export interface InspectState {
  loading: boolean;
  place: Place | null;
  weather: WeatherResponse | null;
  error: string | null;
}

export function MapInspector({
  state,
  onClose,
  onOpenForecast,
}: {
  state: InspectState;
  onClose: () => void;
  onOpenForecast: (place: Place) => void;
}) {
  const { loading, place, weather, error } = state;
  const current = weather?.current;

  return (
    <div className="glass-strong pointer-events-auto w-full overflow-hidden rounded-2xl sm:w-[340px]">
      <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-cyan/70">
            <MapPin className="size-3" /> Inspected point
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-ice">
            {place ? `${place.name} ${flagEmoji(place.country_code)}` : loading ? "Resolving location…" : "Map point"}
          </p>
          <p className="truncate text-[10px] text-mist/40">
            {place ? placeSubtitle(place) : state.loading ? "Reverse geocoding" : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close map inspector"
          className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-white/10 text-mist/50 transition hover:text-ice"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {loading && (
        <div className="flex items-center gap-2 px-4 py-8 text-xs text-mist/55">
          <Loader2 className="size-4 animate-spin text-cyan" /> Fetching live conditions for this point…
        </div>
      )}

      {error && !loading && <p className="px-4 py-6 text-xs leading-relaxed text-rose/80">{error}</p>}

      {weather && current && !loading && (
        <div className="px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-start">
                <span className="tabular text-4xl font-light leading-none text-ice">{Math.round(current.temperature ?? 0)}</span>
                <span className="mt-0.5 text-sm text-mist/50">°C</span>
              </div>
              <p className="mt-1 text-xs text-ice/75">{current.condition.label}</p>
              <p className="text-[10px] text-mist/40">Feels like {temp(current.apparent_temperature)}</p>
            </div>
            <WeatherIcon icon={current.condition.icon} isDay={current.is_day} size={64} />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { label: "Humidity", value: percent(current.humidity) },
              { label: "Wind", value: `${wind(current.wind_speed)} km/h` },
              { label: "Pressure", value: `${pressure(current.pressure)} hPa` },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-2 py-1.5">
                <p className="text-[8px] uppercase tracking-wider text-mist/40">{item.label}</p>
                <p className="tabular mt-0.5 text-[11px] text-ice/85">{item.value}</p>
              </div>
            ))}
          </div>

          <p className="mt-3 text-[9px] text-mist/35">
            Observation {clockLabel(current.time)} local · Open-Meteo · {weather.location.timezone}
          </p>

          <button
            type="button"
            onClick={() => place && onOpenForecast(place)}
            className="focus-ring mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan/25 bg-cyan/10 px-3 py-2 text-xs font-medium text-cyan transition hover:bg-cyan/15"
          >
            Open full forecast <ArrowRight className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
