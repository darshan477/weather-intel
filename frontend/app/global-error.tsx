"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          background: "#03050b",
          color: "#eaf2ff",
          fontFamily: "Segoe UI, system-ui, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "520px",
            width: "100%",
            borderRadius: "24px",
            border: "1px solid rgba(255,255,255,0.08)",
            background: "rgba(10,16,29,0.92)",
            padding: "36px",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "22px", margin: "0 0 8px", fontWeight: 600 }}>The app could not start</h1>
          <p style={{ margin: "0 0 20px", fontSize: "14px", lineHeight: 1.6, color: "#94a5c4" }}>
            A fatal error stopped the interface from rendering. Retry, and if it keeps happening reload the page.
          </p>
          <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                borderRadius: "12px",
                border: "1px solid rgba(79,214,255,0.25)",
                background: "rgba(79,214,255,0.1)",
                color: "#4fd6ff",
                padding: "8px 16px",
                fontSize: "12px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              <RotateCcw size={14} /> Try again
            </button>
            <Link
              href="/"
              style={{
                borderRadius: "12px",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#94a5c4",
                padding: "8px 16px",
                fontSize: "12px",
                textDecoration: "none",
              }}
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
