"use client";

import {
  AttributionControl,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type MapMouseEvent,
} from "maplibre-gl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe2, Layers3, Locate, Map as MapIcon, Search, TriangleAlert } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { buildFieldImage, sampleField } from "@/lib/mapImage";
import { placeToParams } from "@/lib/location";
import { useMapField, useOverlays } from "@/lib/hooks";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/cn";
import { useSearch } from "@/components/search/SearchProvider";
import { LayerSwitcher, type MapLayerId } from "./LayerSwitcher";
import { MapLegend } from "./MapLegend";
import { MapInspector, type InspectState } from "./MapInspector";

const STYLE_URL = "https://tiles.openfreemap.org/styles/dark";
const WORLD_BOUNDS: [[number, number], [number, number], [number, number], [number, number]] = [
  [-180, 90],
  [180, 90],
  [180, -90],
  [-180, -90],
];

function createMarkerElement() {
  const element = document.createElement("div");
  element.className = "relative flex size-6 items-center justify-center";
  element.innerHTML = `
    <span class="absolute inline-flex size-6 animate-ping rounded-full bg-cyan/35"></span>
    <span class="relative inline-flex size-2.5 rounded-full bg-cyan ring-2 ring-white/70 shadow-[0_0_18px_rgba(79,214,255,0.9)]"></span>
  `;
  return element;
}

export function WeatherMap() {
  const router = useRouter();
  const { openSearch } = useSearch();
  const containerRef = useRef<HTMLDivElement>(null);
  const windCanvasRef = useRef<HTMLCanvasElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const inspectSeq = useRef(0);
  const inspectRef = useRef<(lat: number, lon: number) => void>(() => {});

  const [mapReady, setMapReady] = useState(false);
  const [layer, setLayer] = useState<MapLayerId>("temperature");
  const [globe, setGlobe] = useState(false);
  const [raster, setRaster] = useState(false);
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  const { data: field, loading, error: fieldError } = useMapField(layer);
  const overlays = useOverlays();
  const rasterAvailable = overlays?.raster_tiles.available ?? false;

  const inspectPoint = useCallback(async (latitude: number, longitude: number) => {
    const sequence = ++inspectSeq.current;
    setInspect({ loading: true, place: null, weather: null, error: null });
    try {
      const place = await api.reverse(latitude, longitude);
      if (sequence !== inspectSeq.current) return;
      const weather = await api.weather({
        lat: latitude,
        lon: longitude,
        name: place.name,
        country: place.country ?? undefined,
        country_code: place.country_code ?? undefined,
        admin1: place.admin1 ?? undefined,
        includeAi: false,
      });
      if (sequence !== inspectSeq.current) return;
      setInspect({ loading: false, place, weather, error: null });
    } catch (error) {
      if (sequence !== inspectSeq.current) return;
      setInspect({
        loading: false,
        place: null,
        weather: null,
        error: error instanceof ApiError ? error.message : "Could not load conditions for this point.",
      });
    }
  }, []);

  inspectRef.current = (lat, lon) => void inspectPoint(lat, lon);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let map: MapLibreMap;
    try {
      // The bundler emits MapLibre's worker as a separate asset, which Next's
      // dev server does not serve as JavaScript. Point MapLibre at the copy in
      // /public instead (copied by scripts/copy-maplibre-worker.mjs).
      setWorkerUrl("/maplibre-gl-worker.mjs");
      map = new MapLibreMap({
        container: containerRef.current,
        style: STYLE_URL,
        center: [18, 18],
        zoom: 1.55,
        minZoom: 0.8,
        maxZoom: 9,
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
      });
    } catch (error) {
      setMapError(error instanceof Error ? error.message : "Map could not initialise.");
      return;
    }
    mapRef.current = map;
    // The container can be measured before the responsive layout settles (for
    // example `100dvh` on first paint), which leaves MapLibre at its 400×300
    // fallback. Track the real size and resize whenever it changes.
    const container = containerRef.current;
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(container);
    requestAnimationFrame(() => map.resize());
    map.addControl(new NavigationControl({ showCompass: false }), "top-right");
    map.addControl(
      new AttributionControl({
        compact: true,
        customAttribution:
          'Basemap <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · Data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · Weather © <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>',
      }),
      "bottom-right",
    );

    // "load" waits for the first painted frame; "style.load" is enough to start
    // adding weather layers and keeps the UI usable when rendering is throttled
    // (for example a background tab).
    map.on("load", () => setMapReady(true));
    map.on("style.load", () => {
      setMapReady(true);
      setMapError(null);
    });
    map.on("error", (event) => {
      const message = event.error?.message ?? "";
      // Renderer warnings from software WebGL (headless/CI) are not fatal and
      // must not replace the map with an error banner.
      if (/outside of bounds|WebGL|GPU stall|readpixels/i.test(message)) return;
      if (!map.isStyleLoaded()) {
        setMapError("The basemap could not be loaded. Check your connection and try again.");
      }
    });

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const handler = (event: MapMouseEvent) => {
      const { lat, lng } = event.lngLat;
      if (markerRef.current) {
        markerRef.current.setLngLat([lng, lat]);
      } else {
        markerRef.current = new Marker({ element: createMarkerElement() }).setLngLat([lng, lat]).addTo(map);
      }
      inspectRef.current(lat, lng);
    };
    map.on("click", handler);
    return () => {
      map.off("click", handler);
    };
  }, [mapReady]);

  // Weather field / raster layer management
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const removeLayers = () => {
      for (const id of ["field-layer", "ow-layer"]) {
        if (map.getLayer(id)) map.removeLayer(id);
      }
      for (const id of ["field-source", "ow-source"]) {
        if (map.getSource(id)) map.removeSource(id);
      }
    };

    removeLayers();

    const styleLayers = map.getStyle()?.layers ?? [];
    const firstSymbol = styleLayers.find((item) => item.type === "symbol")?.id;

    if (raster && rasterAvailable) {
      try {
        map.addSource("ow-source", {
          type: "raster",
          tiles: [`${api.base}/api/v1/map/tiles/${layer}/{z}/{x}/{y}.png`],
          tileSize: 256,
          attribution: "Weather tiles © OpenWeather",
        });
        map.addLayer(
          {
            id: "ow-layer",
            type: "raster",
            source: "ow-source",
            paint: { "raster-opacity": 0.82, "raster-fade-duration": 0 },
          },
          firstSymbol,
        );
      } catch {
        setMapError("OpenWeather raster tiles could not be added.");
      }
      return;
    }

    if (!field || field.layer !== layer) return;
    const url = buildFieldImage(field);
    if (!url) return;
    try {
      map.addSource("field-source", { type: "image", url, coordinates: WORLD_BOUNDS });
      map.addLayer(
        {
          id: "field-layer",
          type: "raster",
          source: "field-source",
          paint: {
            "raster-opacity": 1,
            "raster-fade-duration": 0,
            "raster-resampling": "linear",
          },
        },
        firstSymbol,
      );
    } catch {
      setMapError("Weather field could not be rendered.");
    }
  }, [field, layer, mapReady, raster, rasterAvailable]);

  // Animated wind particles
  useEffect(() => {
    const map = mapRef.current;
    const canvas = windCanvasRef.current;
    if (!map || !canvas || !mapReady || layer !== "wind" || raster || !field || field.layer !== "wind") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = canvas.getContext("2d");
    if (!context) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 1;
    let height = 1;
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const rect = map.getContainer().getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    interface Particle {
      x: number;
      y: number;
      age: number;
      maxAge: number;
    }

    const spawn = (): Particle => ({
      x: Math.random() * width,
      y: Math.random() * height,
      age: Math.random() * 50,
      maxAge: 45 + Math.random() * 70,
    });

    let particles: Particle[] = Array.from({ length: 650 }, spawn);

    const frame = (now: number) => {
      const delta = Math.min(2.2, (now - last) / 16.67);
      last = now;
      context.globalCompositeOperation = "destination-out";
      context.fillStyle = "rgba(0,0,0,0.085)";
      context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = "source-over";

      for (const particle of particles) {
        const point = map.unproject([particle.x, particle.y]);
        const sample = sampleField(field, point.lat, point.lng);
        if (!sample) {
          Object.assign(particle, spawn());
          continue;
        }
        const radians = (sample.direction * Math.PI) / 180;
        const u = -Math.sin(radians);
        const v = -Math.cos(radians);
        const speed = 0.7 + Math.min(3.4, sample.speed / 16);
        const nx = particle.x + u * speed * delta;
        const ny = particle.y - v * speed * delta;

        const alpha = 0.22 + Math.min(0.5, sample.speed / 130);
        context.strokeStyle =
          sample.speed > 55
            ? `rgba(255, 156, 120, ${alpha})`
            : sample.speed > 28
              ? `rgba(196, 240, 255, ${alpha})`
              : `rgba(110, 200, 255, ${alpha})`;
        context.lineWidth = 0.9;
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(nx, ny);
        context.stroke();

        particle.x = nx;
        particle.y = ny;
        particle.age += delta;
        if (particle.age > particle.maxAge || nx < -10 || nx > width + 10 || ny < -10 || ny > height + 10) {
          Object.assign(particle, spawn());
          particle.age = 0;
        }
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      context.clearRect(0, 0, width, height);
    };

    start();
    map.on("movestart", stop);
    map.on("zoomstart", stop);
    map.on("moveend", start);
    map.on("zoomend", start);
    const observer = new ResizeObserver(() => {
      resize();
      particles = Array.from({ length: 650 }, spawn);
    });
    observer.observe(map.getContainer());

    return () => {
      stop();
      observer.disconnect();
      map.off("movestart", stop);
      map.off("zoomstart", stop);
      map.off("moveend", start);
      map.off("zoomend", start);
    };
  }, [field, layer, mapReady, raster]);

  const toggleGlobe = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !globe;
    try {
      map.setProjection({ type: next ? "globe" : "mercator" });
      setGlobe(next);
    } catch {
      setMapError("This browser could not switch to globe projection.");
    }
  };

  const resetView = () => {
    mapRef.current?.flyTo({ center: [18, 18], zoom: 1.55, pitch: 0, bearing: 0, duration: 900 });
  };

  const openForecast = (place: Place) => {
    router.push(`/?${placeToParams(place).toString()}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-cyan/60">
            <MapIcon className="size-3" /> Global intelligence
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-ice sm:text-3xl">Weather map</h1>
          <p className="mt-1 text-xs text-mist/50">
            Live model fields, wind particles and official alerts. Click any point to inspect it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openSearch}
            className="focus-ring glass glass-hover flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] text-mist/70 transition hover:text-ice"
          >
            <Search className="size-3.5" /> Search
          </button>
          <button
            type="button"
            onClick={toggleGlobe}
            className={cn(
              "focus-ring glass glass-hover flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] transition",
              globe ? "text-cyan" : "text-mist/70 hover:text-ice",
            )}
            aria-pressed={globe}
          >
            <Globe2 className="size-3.5" /> {globe ? "Globe" : "2D map"}
          </button>
          <button
            type="button"
            onClick={resetView}
            className="focus-ring glass glass-hover flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] text-mist/70 transition hover:text-ice"
          >
            <Locate className="size-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={() => rasterAvailable && setRaster((current) => !current)}
            disabled={!rasterAvailable}
            title={
              rasterAvailable
                ? "Toggle high-resolution OpenWeather tiles"
                : "Set OPENWEATHER_API_KEY on the backend to enable raster tiles"
            }
            className={cn(
              "focus-ring glass glass-hover flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] transition disabled:cursor-not-allowed disabled:opacity-40",
              raster ? "text-cyan" : "text-mist/70 hover:text-ice",
            )}
          >
            <Layers3 className="size-3.5" /> Hi-res
          </button>
        </div>
      </div>

      <div className="relative h-[calc(100dvh-260px)] min-h-[520px] overflow-hidden rounded-[26px] border border-white/10 bg-[#070d16] shadow-[0_40px_100px_-50px_rgba(0,0,0,1)] lg:h-[calc(100dvh-190px)]">
        <div ref={containerRef} className="h-full w-full" />
        <canvas ref={windCanvasRef} className="pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />

        {!mapReady && !mapError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-abyss/60 backdrop-blur-sm">
            <div className="size-8 animate-spin rounded-full border-2 border-white/10 border-t-cyan" />
            <p className="text-xs text-mist/55">Loading the global basemap…</p>
          </div>
        )}

        {mapError && (
          <div className="pointer-events-none absolute inset-x-4 bottom-16 z-20 flex items-start gap-2 rounded-xl border border-rose/25 bg-rose/10 px-3 py-2 text-[11px] text-rose/85 backdrop-blur-md">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
            <span className="flex-1">{mapError}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col gap-2 sm:inset-x-4 sm:top-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="pointer-events-auto max-w-full">
            <LayerSwitcher layer={layer} onChange={setLayer} loading={loading} />
          </div>
          {fieldError && (
            <div className="pointer-events-auto rounded-xl border border-amber/25 bg-amber/10 px-3 py-2 text-[10px] text-amber/85 backdrop-blur-md">
              {fieldError}
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden sm:block">
          <MapLegend field={field} loading={loading} />
        </div>

        {inspect && (
          <div className="absolute inset-x-2 bottom-2 z-30 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-16 sm:w-[340px]">
            <MapInspector state={inspect} onClose={closeInspector} onOpenForecast={openForecast} />
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-t from-abyss/50 to-transparent sm:hidden" />
      </div>

      <p className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-mist/30">
        <span>
          Fields are sampled on a 15° global grid and interpolated for display — not radar. Wind particles animate the
          current-hour model direction.
        </span>
        <span>Click the map to inspect any coordinate.</span>
      </p>
    </div>
  );

  function closeInspector() {
    markerRef.current?.remove();
    markerRef.current = null;
    setInspect(null);
  }
}
