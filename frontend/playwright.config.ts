import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end checks against the locally running stack:
 *   backend  http://localhost:8000  (uvicorn)
 *   frontend http://localhost:3000  (next dev)
 *
 * Start both first (see README), then: npm run test:e2e
 */
export default defineConfig({
  testDir: "./e2e",
  // Real upstream weather APIs are involved (Open-Meteo, Nominatim, CAMS), so
  // allow generous headroom for a cold cache or a slow provider response.
  timeout: 150_000,
  expect: { timeout: 25_000 },
  fullyParallel: false,
  // Real upstream APIs plus a local dev machine can stall briefly; one retry
  // distinguishes a slow run from a genuine failure.
  retries: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    video: "off",
    screenshot: "only-on-failure",
    launchOptions: {
      args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
