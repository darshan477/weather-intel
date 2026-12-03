"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";
import type { BriefPoint, MapField, OverlaysResponse, Place, WeatherResponse } from "./types";

const REFRESH_MS = 10 * 60 * 1000;

export function useWeather(
  place: Place | null,
  options: { includeAi?: boolean; enabled?: boolean } = {},
) {
  const { includeAi = true, enabled = true } = options;
  const [data, setData] = useState<WeatherResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(place) && enabled);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abortRef.current?.abort();
    };
  }, []);

  const key = place ? `${place.latitude.toFixed(4)},${place.longitude.toFixed(4)},${place.name}` : "none";

  const load = useCallback(
    async (mode: "initial" | "refresh" = "initial", force = false) => {
      if (!place || !enabled) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (mode === "initial") setLoading(true);
      else setRefreshing(true);

      try {
        const response = await api.weather({
          lat: place.latitude,
          lon: place.longitude,
          name: place.name,
          country: place.country ?? undefined,
          country_code: place.country_code ?? undefined,
          admin1: place.admin1 ?? undefined,
          timezone: place.timezone || "auto",
          includeAi,
          refresh: force,
        });
        if (!mounted.current || controller.signal.aborted) return;
        setData(response);
        setError(null);
        setLastUpdated(Date.now());
      } catch (err) {
        if ((err as Error).name === "AbortError" || controller.signal.aborted) return;
        if (!mounted.current) return;
        setError(err instanceof ApiError ? err.message : "Unable to load weather data.");
      } finally {
        if (mounted.current && !controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, enabled, includeAi],
  );

  useEffect(() => {
    if (!place || !enabled) {
      setLoading(false);
      return;
    }
    setData(null);
    setError(null);
    void load("initial");
    const timer = window.setInterval(() => void load("refresh"), REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastUpdated > 5 * 60 * 1000) {
        void load("refresh");
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  const refresh = useCallback(() => load("refresh", true), [load]);

  return { data, error, loading, refreshing, lastUpdated, refresh, reload: () => load("initial") };
}

export function useBrief(locations: Array<{ latitude: number; longitude: number }>) {
  const [points, setPoints] = useState<BriefPoint[]>([]);
  const key = locations.map((l) => `${l.latitude.toFixed(2)},${l.longitude.toFixed(2)}`).join(";");

  useEffect(() => {
    if (!key) {
      setPoints([]);
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const response = await api.brief(
          key.split(";").map((pair) => {
            const [latitude, longitude] = pair.split(",").map(Number);
            return { latitude, longitude };
          }),
        );
        if (!cancelled) setPoints(response.points);
      } catch {
        if (!cancelled) setPoints([]);
      }
    };
    void load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [key]);

  return points;
}

export function useMapField(layer: string, enabled = true) {
  const [data, setData] = useState<MapField | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    api
      .mapField(layer, controller.signal)
      .then((response) => setData(response))
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setError(err instanceof ApiError ? err.message : "Map data unavailable.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [layer, enabled]);

  return { data, loading, error };
}

export function useOverlays() {
  const [data, setData] = useState<OverlaysResponse | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    api
      .overlays(controller.signal)
      .then(setData)
      .catch(() => setData(null));
    return () => controller.abort();
  }, []);
  return data;
}

export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}
