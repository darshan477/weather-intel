"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useBrief } from "@/lib/hooks";
import type { BriefPoint, Place, SavedLocation } from "@/lib/types";
import { useToast } from "./ToastProvider";

const CACHE_KEY = "stratos.saved.v1";

interface SavedContextValue {
  locations: SavedLocation[];
  loading: boolean;
  syncing: boolean;
  offline: boolean;
  isSaved: (place: Place) => boolean;
  savedId: (place: Place) => number | null;
  toggle: (place: Place) => Promise<void>;
  remove: (id: number) => Promise<void>;
  briefFor: (lat: number, lon: number) => BriefPoint | null;
  refresh: () => void;
}

const SavedContext = createContext<SavedContextValue | null>(null);

function samePoint(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  return Math.abs(a.latitude - b.latitude) < 0.001 && Math.abs(a.longitude - b.longitude) < 0.001;
}

function readCache(): SavedLocation[] {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as SavedLocation[]) : [];
  } catch {
    return [];
  }
}

export function SavedLocationsProvider({ children }: { children: React.ReactNode }) {
  const [locations, setLocations] = useState<SavedLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [offline, setOffline] = useState(false);
  const { push } = useToast();
  const hydrated = useRef(false);

  const fetchAll = useCallback(async () => {
    setSyncing(true);
    try {
      const response = await api.saved.list();
      setLocations(response.locations);
      setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    setLocations(readCache());
    hydrated.current = true;
    void fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(locations));
    } catch {
      /* ignore quota errors */
    }
  }, [locations]);

  const briefs = useBrief(locations);

  const isSaved = useCallback((place: Place) => locations.some((item) => samePoint(item, place)), [locations]);
  const savedId = useCallback(
    (place: Place) => locations.find((item) => samePoint(item, place))?.id ?? null,
    [locations],
  );

  const toggle = useCallback(
    async (place: Place) => {
      const existing = locations.find((item) => samePoint(item, place));
      if (existing) {
        setLocations((current) => current.filter((item) => item.id !== existing.id));
        try {
          await api.saved.remove(existing.id);
          push(`Removed ${place.name} from saved locations`, "info");
        } catch (error) {
          setLocations((current) => [...current, existing]);
          push(error instanceof ApiError ? error.message : "Could not remove location", "error");
        }
        return;
      }

      const optimistic: SavedLocation = {
        id: -Date.now(),
        created_at: new Date().toISOString(),
        ...place,
      };
      setLocations((current) => [...current, optimistic]);
      try {
        const saved = await api.saved.add(place);
        setLocations((current) => current.map((item) => (item.id === optimistic.id ? saved : item)));
        push(`${place.name} saved`, "success");
      } catch (error) {
        setLocations((current) => current.filter((item) => item.id !== optimistic.id));
        push(
          error instanceof ApiError ? error.message : "Could not save location — check the backend connection",
          "error",
        );
      }
    },
    [locations, push],
  );

  const remove = useCallback(
    async (id: number) => {
      const existing = locations.find((item) => item.id === id);
      if (!existing) return;
      setLocations((current) => current.filter((item) => item.id !== id));
      try {
        await api.saved.remove(id);
      } catch (error) {
        setLocations((current) => [...current, existing]);
        push(error instanceof ApiError ? error.message : "Could not remove location", "error");
      }
    },
    [locations, push],
  );

  const briefFor = useCallback(
    (lat: number, lon: number) => briefs.find((item) => samePoint(item, { latitude: lat, longitude: lon })) ?? null,
    [briefs],
  );

  const value = useMemo(
    () => ({
      locations,
      loading,
      syncing,
      offline,
      isSaved,
      savedId,
      toggle,
      remove,
      briefFor,
      refresh: fetchAll,
    }),
    [locations, loading, syncing, offline, isSaved, savedId, toggle, remove, briefFor, fetchAll],
  );

  return <SavedContext.Provider value={value}>{children}</SavedContext.Provider>;
}

export function useSavedLocations(): SavedContextValue {
  const context = useContext(SavedContext);
  if (!context) throw new Error("useSavedLocations must be used inside SavedLocationsProvider");
  return context;
}
