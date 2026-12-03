"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Clock3, Command, Loader2, LocateFixed, MapPin, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { flagEmoji, placeSubtitle } from "@/lib/format";
import { useDebounced } from "@/lib/hooks";
import { POPULAR, rememberPlace } from "@/lib/location";
import type { Place } from "@/lib/types";

const RECENT_KEY = "stratos.recent";

function readRecent(): Place[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as Place[]) : [];
  } catch {
    return [];
  }
}

function pushRecent(place: Place) {
  try {
    const current = readRecent().filter(
      (item) => Math.abs(item.latitude - place.latitude) > 0.001 || Math.abs(item.longitude - place.longitude) > 0.001,
    );
    window.localStorage.setItem(RECENT_KEY, JSON.stringify([place, ...current].slice(0, 5)));
  } catch {
    /* ignore */
  }
}

export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<Place[]>([]);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounced = useDebounced(query.trim(), 260);

  useEffect(() => {
    if (!open) return;
    setRecent(readRecent());
    setQuery("");
    setResults([]);
    setError(null);
    setLocationError(null);
    setActive(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (debounced.length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .search(debounced, controller.signal)
      .then((response) => {
        setResults(response.results);
        setActive(0);
      })
      .catch((err) => {
        if ((err as Error).name === "AbortError") return;
        setError(err instanceof ApiError ? err.message : "Search is unavailable right now.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debounced, open]);

  const choose = useCallback(
    (place: Place) => {
      rememberPlace(place);
      pushRecent(place);
      onClose();
      const params = new URLSearchParams({
        lat: place.latitude.toFixed(4),
        lon: place.longitude.toFixed(4),
        name: place.name,
      });
      if (place.country) params.set("country", place.country);
      if (place.country_code) params.set("cc", place.country_code);
      if (place.admin1) params.set("admin1", place.admin1);
      if (place.timezone) params.set("tz", place.timezone);
      if (place.kind) params.set("kind", place.kind);
      router.push(`/?${params.toString()}`);
    },
    [onClose, router],
  );

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const place = await api.reverse(position.coords.latitude, position.coords.longitude);
          setLocating(false);
          choose(place);
        } catch {
          setLocating(false);
          setLocationError("Located you, but reverse geocoding failed. Try searching instead.");
        }
      },
      () => {
        setLocating(false);
        setLocationError("Location permission denied. Search for a city instead.");
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 300_000 },
    );
  }, [choose]);

  const list = query.trim().length >= 2 ? results : recent.length ? recent : POPULAR;
  const heading = query.trim().length >= 2 ? "Worldwide results" : recent.length ? "Recent" : "Explore the world";

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => Math.min(current + 1, list.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter" && list[active]) {
      event.preventDefault();
      choose(list[active]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh] sm:pt-[16vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div
            className="absolute inset-0 bg-abyss/75 backdrop-blur-md"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search worldwide locations"
            initial={{ opacity: 0, y: -14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.99 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="glass-strong relative w-full max-w-2xl overflow-hidden rounded-3xl"
          >
            <div className="flex items-center gap-3 border-b border-white/8 px-5 py-4">
              <Search className="size-5 text-cyan/80" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search any city, country or region…"
                className="h-8 flex-1 bg-transparent text-base text-ice outline-none placeholder:text-mist/45"
                autoComplete="off"
                spellCheck={false}
                aria-label="Search locations"
              />
              {loading ? (
                <Loader2 className="size-4 animate-spin text-cyan" />
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] text-mist/70 transition hover:text-ice"
                >
                  <span>ESC</span>
                  <X className="size-3" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between px-5 pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-mist/50">{heading}</p>
              <button
                type="button"
                onClick={locate}
                disabled={locating}
                className="flex items-center gap-1.5 text-[11px] text-cyan/80 transition hover:text-cyan disabled:opacity-50"
              >
                {locating ? <Loader2 className="size-3 animate-spin" /> : <LocateFixed className="size-3" />}
                Use my location
              </button>
            </div>

            <div className="max-h-[52vh] overflow-y-auto px-2 pb-2 pt-2">
              {error && <p className="px-3 py-4 text-sm text-rose">{error}</p>}
              {locationError && <p className="px-3 py-2 text-xs text-amber">{locationError}</p>}
              {!error && list.length === 0 && !loading && query.trim().length >= 2 && (
                <div className="px-3 py-8 text-center text-sm text-mist/70">
                  No places match “{query}”. Try a different spelling or a nearby city.
                </div>
              )}
              {list.map((place, index) => (
                <button
                  key={`${place.latitude}-${place.longitude}-${place.name}-${index}`}
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(place)}
                  className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${
                    active === index ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"
                  }`}
                >
                  <span className="flex size-9 items-center justify-center rounded-xl border border-white/8 bg-white/[0.03] text-base">
                    {place.country_code ? flagEmoji(place.country_code) : <MapPin className="size-4 text-cyan/70" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-ice">{place.name}</span>
                      {place.kind === "country" && (
                        <span className="rounded-full border border-violet/30 bg-violet/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-violet">
                          Country
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-mist/60">{placeSubtitle(place)}</span>
                  </span>
                  {index < 4 && query.trim().length < 2 && !recent.length ? (
                    <span className="hidden items-center gap-1 text-[10px] text-mist/35 sm:flex">
                      <Clock3 className="size-3" /> Popular
                    </span>
                  ) : null}
                  <ArrowRight className="size-4 text-mist/30 transition group-hover:text-cyan" />
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-white/8 px-5 py-3 text-[11px] text-mist/45">
              <span className="flex items-center gap-1.5">
                <Command className="size-3" /> K to open anywhere
              </span>
              <span className="hidden sm:inline">↑ ↓ to navigate · Enter to select</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
