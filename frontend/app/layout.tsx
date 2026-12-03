import type { Metadata, Viewport } from "next";
import "./globals.css";
import "maplibre-gl/dist/maplibre-gl.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { AppShell } from "@/components/shell/AppShell";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "Stratos — Worldwide Weather Intelligence",
    template: "%s · Stratos",
  },
  description:
    "Live worldwide weather intelligence: current conditions, 24-hour and 7-day forecasts, air quality, official alerts, interactive global weather layers and data-grounded AI briefings.",
  applicationName: "Stratos",
  keywords: ["weather", "forecast", "air quality", "weather map", "worldwide weather", "AI weather"],
  authors: [{ name: "Stratos" }],
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Stratos — Worldwide Weather Intelligence",
    description:
      "Real observations and forecasts for every city on Earth, with an interactive global weather map and data-grounded AI briefings.",
    type: "website",
    siteName: "Stratos",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Stratos — Worldwide Weather Intelligence",
    description: "Live global weather, air quality, alerts and map layers.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#03050b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
