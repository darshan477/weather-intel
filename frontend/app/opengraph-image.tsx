import { ImageResponse } from "next/og";

export const alt = "Stratos — Worldwide Weather Intelligence";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #03050b 0%, #071426 55%, #0b2340 100%)",
          color: "#eaf2ff",
          fontFamily: "Segoe UI, system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(140deg, #4fd6ff, #2f7bff)",
              color: "#03050b",
              fontSize: 30,
              fontWeight: 700,
            }}
          >
            S
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: "0.18em" }}>STRATOS</span>
            <span style={{ fontSize: 16, color: "#94a5c4", letterSpacing: "0.22em" }}>WEATHER INTELLIGENCE</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span style={{ fontSize: 64, fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
            Every city. Every hour.
          </span>
          <span style={{ fontSize: 28, color: "#94a5c4", maxWidth: 900, lineHeight: 1.4 }}>
            Live conditions, hourly and 7-day forecasts, air quality, alerts and global map layers — from real data.
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: 20, color: "#4fd6ff" }}>
          <div style={{ width: 10, height: 10, borderRadius: 999, background: "#34e5c4" }} />
          <span>Open-Meteo · CAMS · OpenStreetMap</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
