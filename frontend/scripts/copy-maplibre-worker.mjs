// MapLibre ships its web worker as a separate ESM file. Next's bundler does
// not serve that chunk with a JavaScript MIME type in every mode, so copy the
// exact worker from the installed package into /public and let the app point
// MapLibre at it with setWorkerUrl().
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(dirname(require.resolve("maplibre-gl/package.json")), "dist", "maplibre-gl-worker.mjs");
const target = join(root, "public", "maplibre-gl-worker.mjs");

await mkdir(dirname(target), { recursive: true });
await copyFile(source, target);
console.log(`[maplibre] copied worker -> ${target}`);
