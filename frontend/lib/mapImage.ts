import { colorAt, MAP_SCALES } from "./weather";
import type { MapField } from "./types";

const LUT_SIZE = 256;

function parseRgba(value: string): [number, number, number] {
  const match = /rgba?\(([^)]+)\)/.exec(value);
  if (!match) return [120, 160, 210];
  const parts = match[1].split(",").map((part) => Number(part.trim()));
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function buildLut(layer: string, min: number, max: number): Uint8ClampedArray {
  const scale = MAP_SCALES[layer];
  const lut = new Uint8ClampedArray(LUT_SIZE * 3);
  for (let index = 0; index < LUT_SIZE; index++) {
    const value = min + ((max - min) * index) / (LUT_SIZE - 1);
    const [r, g, b] = parseRgba(colorAt(scale.stops, value));
    lut[index * 3] = r;
    lut[index * 3 + 1] = g;
    lut[index * 3 + 2] = b;
  }
  return lut;
}

function alphaFor(layer: string, value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (layer === "precipitation") {
    if (value < 0.02) return 0;
    return Math.min(0.9, 0.42 + Math.log1p(value) * 0.16);
  }
  if (layer === "clouds") return 0.55;
  if (layer === "wind") return 0.62;
  return 0.68;
}

/** Interpolate the coarse global grid into a smooth equirectangular image. */
export function buildFieldImage(field: MapField, width = 1024, height = 512): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return "";

  const { lat_start, lat_step, lat_count, lon_start, lon_step, lon_count } = field.grid;
  const scale = MAP_SCALES[field.layer];
  const min = field.min ?? scale.stops[0][0];
  const max = field.max ?? scale.stops[scale.stops.length - 1][0];
  const span = Math.max(1e-6, max - min);
  const lut = buildLut(field.layer, min, max);
  const image = context.createImageData(width, height);
  const data = image.data;
  const values = field.values;

  for (let y = 0; y < height; y++) {
    const latitude = 90 - ((y + 0.5) / height) * 180;
    const rowf = Math.min(lat_count - 1, Math.max(0, (latitude - lat_start) / lat_step));
    const r0 = Math.floor(rowf);
    const r1 = Math.min(lat_count - 1, r0 + 1);
    const fr = rowf - r0;

    for (let x = 0; x < width; x++) {
      const longitude = -180 + ((x + 0.5) / width) * 360;
      let colf = (longitude - lon_start) / lon_step;
      colf = ((colf % lon_count) + lon_count) % lon_count;
      const c0 = Math.floor(colf) % lon_count;
      const c1 = (c0 + 1) % lon_count;
      const fc = colf - Math.floor(colf);

      const v00 = values[r0]?.[c0];
      const v10 = values[r1]?.[c0];
      const v01 = values[r0]?.[c1];
      const v11 = values[r1]?.[c1];

      let sum = 0;
      let weight = 0;
      const add = (value: number | null | undefined, w: number) => {
        if (value != null && Number.isFinite(value)) {
          sum += value * w;
          weight += w;
        }
      };
      add(v00, (1 - fr) * (1 - fc));
      add(v10, fr * (1 - fc));
      add(v01, (1 - fr) * fc);
      add(v11, fr * fc);

      const offset = (y * width + x) * 4;
      if (weight < 0.2) {
        data[offset + 3] = 0;
        continue;
      }
      const value = sum / weight;
      const index = Math.max(0, Math.min(LUT_SIZE - 1, Math.round(((value - min) / span) * (LUT_SIZE - 1))));
      data[offset] = lut[index * 3];
      data[offset + 1] = lut[index * 3 + 1];
      data[offset + 2] = lut[index * 3 + 2];
      data[offset + 3] = Math.round(alphaFor(field.layer, value) * 255);
    }
  }

  context.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

export interface WindSample {
  speed: number;
  direction: number;
}

export function sampleField(field: MapField, latitude: number, longitude: number): WindSample | null {
  const { lat_start, lat_step, lat_count, lon_start, lon_step, lon_count } = field.grid;
  const rowf = Math.min(lat_count - 1, Math.max(0, (latitude - lat_start) / lat_step));
  const r0 = Math.floor(rowf);
  const r1 = Math.min(lat_count - 1, r0 + 1);
  const fr = rowf - r0;

  let colf = (longitude - lon_start) / lon_step;
  colf = ((colf % lon_count) + lon_count) % lon_count;
  const c0 = Math.floor(colf) % lon_count;
  const c1 = (c0 + 1) % lon_count;
  const fc = colf - Math.floor(colf);

  const weights = [
    [field.values[r0]?.[c0], (1 - fr) * (1 - fc)],
    [field.values[r1]?.[c0], fr * (1 - fc)],
    [field.values[r0]?.[c1], (1 - fr) * fc],
    [field.values[r1]?.[c1], fr * fc],
  ] as Array<[number | null | undefined, number]>;

  const dirWeights = [
    [field.direction?.[r0]?.[c0], (1 - fr) * (1 - fc)],
    [field.direction?.[r1]?.[c0], fr * (1 - fc)],
    [field.direction?.[r0]?.[c1], (1 - fr) * fc],
    [field.direction?.[r1]?.[c1], fr * fc],
  ] as Array<[number | null | undefined, number]>;

  let speed = 0;
  let speedWeight = 0;
  for (const [value, weight] of weights) {
    if (value != null && Number.isFinite(value)) {
      speed += value * weight;
      speedWeight += weight;
    }
  }

  let direction = 0;
  let dirWeight = 0;
  for (const [value, weight] of dirWeights) {
    if (value != null && Number.isFinite(value)) {
      direction += value * weight;
      dirWeight += weight;
    }
  }

  if (speedWeight < 0.2) return null;
  return { speed: speed / speedWeight, direction: dirWeight > 0 ? direction / dirWeight : 0 };
}
