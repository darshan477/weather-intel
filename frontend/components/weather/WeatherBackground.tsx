"use client";

import { useEffect, useMemo, useRef } from "react";
import type { SkyTheme } from "@/lib/weather";

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

export function WeatherBackground({ sky, seed = 7 }: { sky: SkyTheme; seed?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const stars = useMemo(() => {
    const random = seeded(seed * 97 + 13);
    return Array.from({ length: 48 }, () => ({
      left: random() * 100,
      top: random() * 62,
      size: random() * 1.8 + 0.6,
      opacity: random() * 0.6 + 0.25,
      delay: random() * 4,
    }));
  }, [seed]);

  useEffect(() => {
    if (sky.particles === "none") return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    interface Particle {
      x: number;
      y: number;
      speed: number;
      drift: number;
      length: number;
      alpha: number;
      radius: number;
      phase: number;
    }

    let particles: Particle[] = [];

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(sky.particles === "snow" ? 90 : 170, Math.floor((width * height) / 9000));
      const random = seeded(seed * 31 + 5);
      particles = Array.from({ length: count }, () => ({
        x: random() * width,
        y: random() * height,
        speed: sky.particles === "snow" ? random() * 0.5 + 0.25 : random() * 4.5 + 3.5,
        drift: (random() - 0.5) * (sky.particles === "snow" ? 0.6 : 1.4),
        length: random() * 10 + 8,
        alpha: random() * 0.35 + 0.18,
        radius: random() * 1.5 + 0.7,
        phase: random() * Math.PI * 2,
      }));
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        if (sky.particles === "snow") {
          particle.phase += 0.01;
          particle.x += Math.sin(particle.phase) * 0.35 + particle.drift;
          particle.y += particle.speed;
          context.beginPath();
          context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
          context.fillStyle = `rgba(235, 245, 255, ${particle.alpha + 0.25})`;
          context.fill();
        } else {
          particle.x += particle.drift;
          particle.y += particle.speed;
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(particle.x - particle.drift * 1.6, particle.y - particle.length);
          context.strokeStyle =
            sky.particles === "storm"
              ? `rgba(170, 190, 255, ${particle.alpha})`
              : `rgba(130, 205, 255, ${particle.alpha})`;
          context.lineWidth = 1.1;
          context.stroke();
        }
        if (particle.y > height + 20) {
          particle.y = -20;
          particle.x = Math.random() * width;
        }
        if (particle.x > width + 20) particle.x = -20;
        if (particle.x < -20) particle.x = width + 20;
      }
      raf = requestAnimationFrame(draw);
    };

    resize();
    draw();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [sky.particles, seed]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
      style={{
        background: `radial-gradient(120% 90% at 18% 0%, ${sky.glow} 0%, transparent 58%), linear-gradient(165deg, ${sky.from} 0%, ${sky.via} 46%, ${sky.to} 100%)`,
      }}
    >
      <div
        className="absolute -left-[18%] -top-[32%] size-[70vw] max-h-[720px] max-w-[720px] rounded-full opacity-45 blur-[110px]"
        style={{ background: sky.glow, animation: "drift 26s ease-in-out infinite" }}
      />
      <div
        className="absolute -right-[14%] top-[6%] size-[46vw] max-h-[520px] max-w-[520px] rounded-full opacity-25 blur-[100px]"
        style={{ background: sky.accent, animation: "drift 34s ease-in-out infinite reverse" }}
      />

      {sky.stars && (
        <div className="absolute inset-0">
          {stars.map((star, index) => (
            <span
              key={index}
              className="absolute rounded-full bg-white"
              style={{
                left: `${star.left}%`,
                top: `${star.top}%`,
                width: star.size,
                height: star.size,
                opacity: star.opacity,
                animation: `wi-twinkle ${3 + (index % 5)}s ease-in-out ${star.delay}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {sky.particles !== "none" && <canvas ref={canvasRef} className="absolute inset-0" />}

      {sky.particles === "storm" && (
        <div
          className="absolute inset-0"
          style={{ background: "rgba(200, 210, 255, 0.12)", animation: "wi-lightning 9s ease-in-out infinite" }}
        />
      )}

      {sky.haze && (
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.045] to-transparent" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-abyss via-transparent to-transparent" />
      <div className="absolute inset-0 opacity-[0.35] [background-image:radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:26px_26px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
    </div>
  );
}
