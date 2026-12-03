import { expect, test, type Page } from "@playwright/test";

/**
 * These tests run against the real stack and the real Open-Meteo API.
 * They intentionally do not mock fetch: a run proves the integration works.
 */

/**
 * The Next.js dev server compiles CSS/JS chunks on demand, which can keep the
 * browser's `load` event pending far longer than the UI itself. Wait for
 * DOMContentLoaded and then for real rendered content instead.
 */
async function visit(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
}

async function openDashboard(page: Page, query = "") {
  // Playwright creates a fresh browser context per test, so localStorage is
  // already empty; no reload is needed.
  await visit(page, `/${query}`);
  await expect(page.getByText("AI BRIEFING")).toBeVisible({ timeout: 75_000 });
}

test.describe("dashboard", () => {
  test("renders live current conditions, forecasts and provenance", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await openDashboard(page);

    // A real numeric temperature (not a placeholder) is present.
    const hero = page.locator("section").first();
    await expect(hero.getByText(/°C/).first()).toBeVisible();
    await expect(page.getByText("Model analysis", { exact: false }).first()).toBeVisible();
    await expect(page.getByText("Not a station reading")).toBeVisible();

    // Forecast sections are clearly separated from the current observation.
    await expect(page.getByText("Hourly forecast")).toBeVisible();
    await expect(page.getByText("7-day forecast")).toBeVisible();
    await expect(page.getByText("Forecast · not observed")).toBeVisible();

    // Air quality, stats and provenance.
    await expect(page.getByRole("heading", { name: "Air quality" })).toBeVisible();
    await expect(page.getByText("Data sources")).toBeVisible();
    await expect(page.getByText(/Open-Meteo/).filter({ visible: true }).first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("worldwide search selects a city and survives reload", async ({ page }) => {
    await openDashboard(page);

    await page.getByRole("button", { name: "Search locations" }).first().click();
    const dialog = page.getByRole("dialog", { name: "Search worldwide locations" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("textbox", { name: "Search locations" }).fill("Tokyo");
    await dialog.getByRole("button", { name: /Tokyo/ }).first().click();

    await expect(page).toHaveURL(/lat=35\.6/);
    await expect(page.getByRole("heading", { name: "Tokyo" })).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText("AI BRIEFING")).toBeVisible();

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Tokyo" })).toBeVisible({ timeout: 45_000 });
  });

  test("saves a location and shows it in the sidebar", async ({ page, isMobile }) => {
    test.skip(isMobile, "The saved-locations sidebar is desktop-only; the mobile UI keeps the search flow.");

    await openDashboard(page);

    const saveButton = page.getByRole("button", { name: /^Save / }).first();
    await saveButton.click();
    await expect(page.getByRole("button", { name: /Remove .* from saved/ }).first()).toBeVisible();

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText("Saved places")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Remove / }).first()).toBeVisible();
  });

  test("refresh button updates without losing the page", async ({ page }) => {
    await openDashboard(page);
    await page.getByRole("button", { name: "Refresh weather data" }).click();
    await expect(page.getByText("AI BRIEFING")).toBeVisible({ timeout: 45_000 });
  });
});

test.describe("weather map", () => {
  test("renders the basemap, global field and all four layers", async ({ page, isMobile }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await visit(page, "/map");
    await expect(page.getByRole("heading", { name: "Weather map" })).toBeVisible();
    if (!isMobile) {
      // The legend is a desktop-only overlay (`hidden sm:block`).
      await expect(page.getByText(/global sample/)).toBeVisible({ timeout: 60_000 });
    }

    // MapLibre canvas exists and is painted.
    await expect(page.locator(".maplibregl-canvas")).toBeVisible();
    const box = await page.locator(".maplibregl-canvas").boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(300);
    expect(box?.height ?? 0).toBeGreaterThan(300);

    const layers = [
      ["Rainfall", "Precipitation"],
      ["Clouds", "Cloud cover"],
      ["Wind", "Wind speed"],
      ["Temperature", "Temperature"],
    ] as const;

    for (const [button, legend] of layers) {
      const control = page.getByRole("button", { name: button, exact: true });
      await control.click();
      if (isMobile) {
        // The legend is hidden on phones, so verify the selected state instead.
        await expect(control).toHaveAttribute("aria-pressed", "true");
      } else {
        // The legend is rendered uppercase by CSS, so compare case-insensitively.
        await expect(page.getByText(new RegExp(`^${legend}$`, "i")).first()).toBeVisible({ timeout: 45_000 });
      }
    }

    // Inspect a point: real reverse-geocoded place panel appears.
    const map = page.locator(".maplibregl-canvas");
    const bounds = await map.boundingBox();
    if (bounds) {
      await page.mouse.click(bounds.x + bounds.width * 0.52, bounds.y + bounds.height * 0.45);
      // The panel resolves the point via real reverse geocoding and weather.
      await expect(page.getByText("Inspected point")).toBeVisible({ timeout: 45_000 });
      await expect(page.getByRole("button", { name: /Open full forecast/ })).toBeVisible({ timeout: 45_000 });
    }

    expect(errors).toEqual([]);
  });
});

test.describe("data & sources", () => {
  test("documents providers and links the API docs", async ({ page }) => {
    await visit(page, "/about");
    await expect(page.getByRole("heading", { name: /Transparent by design/ })).toBeVisible();
    await expect(page.getByText("Where the data comes from")).toBeVisible();
    await expect(page.getByRole("link", { name: "Open API docs" })).toHaveAttribute("href", "/docs");
    await expect(page.getByText("Security")).toBeVisible();
  });

  test("serves crawl metadata and a branded 404", async ({ page, request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBe(true);
    expect(await robots.text()).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.ok()).toBe(true);
    expect(await sitemap.text()).toContain("<urlset");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.ok()).toBe(true);

    const response = await page.goto("/this-page-does-not-exist", { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /drifted off the map/ })).toBeVisible();
  });
});

test.describe("responsive shell", () => {
  test("keeps navigation usable at every viewport", async ({ page, isMobile }) => {
    await visit(page, "/");
    if (isMobile) {
      await expect(page.getByRole("navigation", { name: "Mobile primary" })).toBeVisible();
    } else {
      await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
    }
  });
});
