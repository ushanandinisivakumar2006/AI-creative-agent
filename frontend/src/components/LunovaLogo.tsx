import React, { useId } from "react";

interface LunovaLogoProps {
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const CONTAINER_SIZES: Record<"xs" | "sm" | "md" | "lg", string> = {
  xs: "h-5 w-5 rounded-md",
  sm: "h-8 w-8 rounded-xl",
  md: "h-9 w-9 rounded-xl",
  lg: "h-11 w-11 rounded-2xl",
};

/**
 * Compact 3D-shaded LUNOVA emblem combining the crystal glass sphere,
 * tilted orbital ring, crescent moon ("Luna"), and 4-point star ("Nova").
 * Syncs live with active theme CSS variables and stays sharp at small sizes.
 */
export const LunovaLogo: React.FC<LunovaLogoProps> = ({
  size = "md",
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-zyrion-bg border border-zyrion-primary/45 shadow-glow-purple ${CONTAINER_SIZES[size]} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" className="h-full w-full">
        <defs>
          <radialGradient id={`lunova-sphere-${uid}`} cx="46%" cy="44%" r="54%">
            <stop offset="0%" stopColor="rgb(var(--zyrion-bg))" stopOpacity="0.95" />
            <stop offset="48%" stopColor="rgb(var(--zyrion-secondary))" stopOpacity="0.55" />
            <stop offset="82%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0.92" />
            <stop offset="100%" stopColor="rgb(var(--zyrion-accent))" />
          </radialGradient>

          <linearGradient id={`lunova-moon-${uid}`} x1="15%" y1="15%" x2="90%" y2="90%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.98)" />
            <stop offset="55%" stopColor="rgb(var(--zyrion-accent))" />
            <stop offset="100%" stopColor="rgb(var(--zyrion-primary))" />
          </linearGradient>

          <linearGradient id={`lunova-ring-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="rgb(var(--zyrion-accent))" />
            <stop offset="38%" stopColor="rgba(255,255,255,0.96)" />
            <stop offset="75%" stopColor="rgb(var(--zyrion-primary))" />
            <stop offset="100%" stopColor="rgb(var(--zyrion-accent))" />
          </linearGradient>
        </defs>

        {/* Back Orbital Ring */}
        <g transform="rotate(-22 32 32)">
          <path
            d="M 5 32 A 27 8.2 0 0 1 59 32"
            fill="none"
            stroke="rgb(var(--zyrion-accent))"
            strokeOpacity="0.58"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </g>

        {/* 3D Crystal Sphere Body */}
        <circle
          cx="32"
          cy="32"
          r="19.5"
          fill={`url(#lunova-sphere-${uid})`}
          stroke="rgb(var(--zyrion-accent) / 0.72)"
          strokeWidth="1.2"
        />

        {/* Top-Left Specular Glass Highlight */}
        <path
          d="M 15.5 29 C 16.6 19.2, 24 14, 34.5 14.5 C 26 16.8, 19.2 22, 15.5 29 Z"
          fill="rgba(255,255,255,0.88)"
        />

        {/* Bottom-Right Caustic Rim */}
        <path
          d="M 29 50.5 A 18.5 18.5 0 0 0 49.5 34"
          fill="none"
          stroke="rgb(var(--zyrion-accent))"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Luna Crescent Moon */}
        <path
          d="M 35 21 C 25.2 22.8, 20.5 31, 23.6 38.8 C 26.8 44.8, 36.5 46, 42.8 40.6 C 36 43.2, 29.8 40.6, 27.8 34.6 C 25.8 29, 28.8 23.5, 35 21 Z"
          fill={`url(#lunova-moon-${uid})`}
        />

        {/* Nova 4-Point Star */}
        <path
          d="M 36.8 25 C 37.4 29.9, 39.1 31.6, 44 32.2 C 39.1 32.8, 37.4 34.5, 36.8 39.4 C 36.2 34.5, 34.5 32.8, 29.6 32.2 C 34.5 31.6, 36.2 29.9, 36.8 25 Z"
          fill="rgb(var(--zyrion-text))"
        />

        {/* Front Orbital Ring */}
        <g transform="rotate(-22 32 32)">
          <path
            d="M 59 32 A 27 8.2 0 0 1 5 32"
            fill="none"
            stroke={`url(#lunova-ring-${uid})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
};
