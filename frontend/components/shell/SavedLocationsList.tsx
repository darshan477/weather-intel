"use client";

import { motion } from "framer-motion";
import { Bookmark, MapPin, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSavedLocations } from "@/components/providers/SavedLocationsProvider";
import { WeatherIcon } from "@/components/weather/WeatherIcon";
import { temp } from "@/lib/format";
import { placeToParams } from "@/lib/location";
import type { Place } from "@/lib/types";
import { useSearch } from "@/components/search/SearchProvider";

export function SavedLocationsList() {
  const { locations, loading, briefFor, remove, offline } = useSavedLocations();
  const router = useRouter();
  const { openSearch } = useSearch();

  const open = (place: Place) => {
    router.push(`/?${placeToParams(place).toString()}`);
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-mist/45">
          <Bookmark className="size-3" /> Saved places
        </p>
        <button
          type="button"
          onClick={openSearch}
          aria-label="Add a saved place"
          className="flex size-6 items-center justify-center rounded-lg text-mist/40 transition hover:bg-white/5 hover:text-cyan"
        >
          <Plus className="size-3.5" />
        </button>
      </div>

      <div className="space-y-1">
        {loading &&
          locations.length === 0 &&
          [0, 1, 2].map((index) => <div key={index} className="skeleton h-12 rounded-xl" />)}

        {!loading && locations.length === 0 && (
          <button
            type="button"
            onClick={openSearch}
            className="flex w-full flex-col items-start gap-1 rounded-xl border border-dashed border-white/10 px-3 py-3 text-left transition hover:border-cyan/25 hover:bg-white/[0.03]"
          >
            <span className="flex items-center gap-1.5 text-xs text-mist/60">
              <MapPin className="size-3.5 text-cyan/60" /> No saved places yet
            </span>
            <span className="text-[10px] text-mist/35">Search a city and tap the bookmark</span>
          </button>
        )}

        {locations.map((place, index) => {
          const brief = briefFor(place.latitude, place.longitude);
          return (
            <motion.div
              key={place.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.03, duration: 0.3 }}
              className="group relative"
            >
              <button
                type="button"
                onClick={() => open(place)}
                className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-white/[0.05]"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/8 bg-white/[0.03]">
                  <WeatherIcon
                    icon={brief?.condition.icon ?? "partly-cloudy"}
                    isDay={brief?.is_day ?? true}
                    size={22}
                    animated={false}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium text-ice/90">{place.name}</span>
                  <span className="block truncate text-[10px] text-mist/40">
                    {place.admin1 ? `${place.admin1}, ` : ""}
                    {place.country || "—"}
                  </span>
                </span>
                <span className="tabular text-sm font-medium text-ice/80">{brief ? temp(brief.temperature) : "—"}</span>
              </button>
              <button
                type="button"
                onClick={() => void remove(place.id)}
                aria-label={`Remove ${place.name}`}
                className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-md bg-panel/80 text-mist/40 opacity-0 transition group-hover:opacity-100 hover:text-rose"
              >
                <X className="size-3" />
              </button>
            </motion.div>
          );
        })}
      </div>

      {offline && locations.length > 0 && (
        <p className="mt-2 px-1 text-[10px] leading-relaxed text-amber/70">
          Offline cache — saved places will sync when the API reconnects.
        </p>
      )}
    </div>
  );
}
