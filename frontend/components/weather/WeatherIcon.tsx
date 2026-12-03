"use client";

import { useId } from "react";

interface Props {
  icon: string;
  isDay?: boolean;
  size?: number;
  className?: string;
  animated?: boolean;
  label?: string;
}

export function WeatherIcon({ icon, isDay = true, size = 64, className = "", animated = true, label }: Props) {
  const uid = useId().replace(/:/g, "");
  const cloudId = `${uid}-cloud`;
  const sunId = `${uid}-sun`;
  const moonId = `${uid}-moon`;
  const rainId = `${uid}-rain`;
  const isNight = !isDay;
  const isStorm = icon.startsWith("thunderstorm");
  const isSnow = icon.includes("snow") || icon === "freezing-drizzle";
  const isRain = icon.includes("rain") || icon === "drizzle" || icon === "freezing-rain";
  const isCloud = icon.includes("cloud") || icon === "overcast" || icon === "unknown";
  const isFog = icon === "fog";

  const cloud = (
    <g className={animated ? "wi-cloud" : undefined}>
      <path
        d="M17 45a8.5 8.5 0 0 1-1.5-16.9 12.5 12.5 0 0 1 23.7-4.2A9.5 9.5 0 0 1 45 45H17Z"
        fill={`url(#${cloudId})`}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="0.7"
      />
    </g>
  );

  const sun = (
    <g>
      <g className={animated ? "wi-rays" : undefined} stroke="#FFD27A" strokeWidth="2.2" strokeLinecap="round" opacity="0.9">
        {Array.from({ length: 8 }).map((_, index) => {
          const angle = (index * Math.PI) / 4;
          const x1 = 32 + Math.cos(angle) * 15.5;
          const y1 = 30 + Math.sin(angle) * 15.5;
          const x2 = 32 + Math.cos(angle) * 20;
          const y2 = 30 + Math.sin(angle) * 20;
          return <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} />;
        })}
      </g>
      <circle cx="32" cy="30" r="11.5" fill={`url(#${sunId})`} />
      <circle cx="32" cy="30" r="11.5" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.6" />
    </g>
  );

  const moon = (
    <g>
      <path
        d="M41 17.5a15 15 0 1 0 7.5 25.5A12.5 12.5 0 0 1 41 17.5Z"
        fill={`url(#${moonId})`}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="0.6"
      />
      <circle cx="19" cy="19" r="1.1" fill="#DCE9FF" opacity="0.9" className={animated ? "wi-twinkle" : undefined} />
      <circle cx="25" cy="13" r="0.8" fill="#DCE9FF" opacity="0.65" />
      <circle cx="16" cy="28" r="0.7" fill="#DCE9FF" opacity="0.55" />
    </g>
  );

  const drops = (
    <g stroke={`url(#${rainId})`} strokeWidth="2.2" strokeLinecap="round">
      {[22, 32, 42].map((x, index) => (
        <line
          key={x}
          x1={x}
          y1="49"
          x2={x - 1.5}
          y2="56"
          className={animated ? "wi-drop" : undefined}
          style={animated ? { animationDelay: `${index * 0.22}s` } : undefined}
        />
      ))}
    </g>
  );

  const flakes = (
    <g fill="#E8F6FF">
      {[22, 32, 42].map((x, index) => (
        <g key={x} className={animated ? "wi-flake" : undefined} style={animated ? { animationDelay: `${index * 0.45}s` } : undefined}>
          <circle cx={x} cy="51" r="1.5" />
          <circle cx={x - 2.2} cy="55" r="1" opacity="0.7" />
        </g>
      ))}
    </g>
  );

  const bolt = (
    <path
      d="M33.5 45 27 56h5l-2 7 10-12h-5.5l3-6Z"
      fill="#FFD166"
      stroke="rgba(255,255,255,0.4)"
      strokeWidth="0.6"
      className={animated ? "wi-bolt" : undefined}
    />
  );

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={sunId} x1="22" y1="18" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFE9A8" />
          <stop offset="0.55" stopColor="#FFC65C" />
          <stop offset="1" stopColor="#FF9D4D" />
        </linearGradient>
        <linearGradient id={moonId} x1="28" y1="14" x2="50" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#AFC4F5" />
        </linearGradient>
        <linearGradient id={cloudId} x1="16" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor={isStorm ? "#8E97B8" : "#F4F9FF"} />
          <stop offset="1" stopColor={isStorm ? "#4A5375" : "#9FB4CF"} />
        </linearGradient>
        <linearGradient id={rainId} x1="20" y1="48" x2="44" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7CE0FF" />
          <stop offset="1" stopColor="#2F7BFF" />
        </linearGradient>
      </defs>

      {(icon === "clear" || icon === "mostly-clear") && (isNight ? moon : sun)}

      {icon === "partly-cloudy" && (
        <>
          <g transform="translate(-4 -3) scale(0.85)">{isNight ? moon : sun}</g>
          {cloud}
        </>
      )}

      {icon === "overcast" && (
        <>
          <g transform="translate(4 -6) scale(0.82)" opacity="0.55">
            {cloud}
          </g>
          {cloud}
        </>
      )}

      {(isCloud || isRain || isSnow || isStorm) && icon !== "partly-cloudy" && icon !== "overcast" && cloud}

      {isFog && (
        <>
          {cloud}
          <g stroke="#C8D5E4" strokeWidth="2.2" strokeLinecap="round" opacity="0.85">
            <line x1="18" y1="50" x2="42" y2="50" />
            <line x1="23" y1="55" x2="47" y2="55" opacity="0.7" />
            <line x1="17" y1="60" x2="37" y2="60" opacity="0.5" />
          </g>
        </>
      )}

      {isRain && drops}
      {isSnow && flakes}
      {isStorm && (
        <>
          {bolt}
          {drops}
        </>
      )}
    </svg>
  );
}
