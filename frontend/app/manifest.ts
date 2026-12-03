import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stratos — Worldwide Weather Intelligence",
    short_name: "Stratos",
    description:
      "Live worldwide weather intelligence: current conditions, hourly and 7-day forecasts, air quality, alerts and interactive global map layers.",
    start_url: "/",
    display: "standalone",
    background_color: "#03050b",
    theme_color: "#03050b",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
