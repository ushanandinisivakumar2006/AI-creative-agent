import React, { useId, useRef, useState } from "react";

interface Realistic3DOrbProps {
  size?: "sm" | "md" | "lg";
  interactive?: boolean;
  className?: string;
}

const SPHERE_SIZES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-10 w-10",
  md: "h-16 w-16",
  lg: "h-20 w-20 sm:h-24 sm:w-24",
};

const WRAPPER_PADDING: Record<"sm" | "md" | "lg", string> = {
  sm: "px-3 py-1",
  md: "px-5 py-2",
  lg: "px-6 py-2.5",
};

const HALO_SIZES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-14 w-14",
  md: "h-24 w-24",
  lg: "h-28 w-28 sm:h-32 sm:w-32",
};

/**
 * Interactive, theme-reactive 3D crystal bubble featuring the LUNOVA
 * crescent moon ("Luna"), 4-point star ("Nova"), and tilted 3D orbital ring.
 * All colors are driven by CSS variables (--zyrion-primary, --zyrion-secondary,
 * --zyrion-accent, --zyrion-bg, --zyrion-text) so Settings updates apply live.
 */
export const Realistic3DOrb: React.FC<Realistic3DOrbProps> = ({
  size = "lg",
  interactive = true,
  className = "",
}) => {
  const uid = useId().replace(/:/g, "");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      rotateX: Number((-ny * 18).toFixed(2)),
      rotateY: Number((nx * 18).toFixed(2)),
      active: true,
    });
  };

  const handleMouseLeave = () => {
    if (!interactive) return;
    setTilt({ rotateX: 0, rotateY: 0, active: false });
  };

  const planetTransform = interactive
    ? `perspective(760px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale3d(${
        tilt.active ? 1.05 : 1
      }, ${tilt.active ? 1.05 : 1}, 1)`
    : undefined;

  const specularShift = interactive
    ? `translate3d(${(-tilt.rotateY * 0.25).toFixed(2)}px, ${(
        tilt.rotateX * 0.25
      ).toFixed(2)}px, 8px)`
    : undefined;

  const moonParallax = interactive
    ? `translate3d(${(tilt.rotateY * 0.3).toFixed(2)}px, ${(
        -tilt.rotateX * 0.3
      ).toFixed(2)}px, 14px)`
    : "translateZ(14px)";

  const starParallax = interactive
    ? `translate3d(${(tilt.rotateY * 0.45).toFixed(2)}px, ${(
        -tilt.rotateX * 0.45
      ).toFixed(2)}px, 20px)`
    : "translateZ(20px)";

  const backRingTransform = interactive
    ? `translate3d(${(-tilt.rotateY * 0.22).toFixed(2)}px, ${(
        tilt.rotateX * 0.22
      ).toFixed(2)}px, -16px)`
    : "translateZ(-16px)";

  const frontRingTransform = interactive
    ? `translate3d(${(tilt.rotateY * 0.35).toFixed(2)}px, ${(
        -tilt.rotateX * 0.35
      ).toFixed(2)}px, 26px)`
    : "translateZ(26px)";

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative inline-flex items-center justify-center select-none ${WRAPPER_PADDING[size]} ${className}`}
      style={{ transformStyle: "preserve-3d" }}
    >
      {/* Ambient Theme-Reactive Atmosphere Halo */}
      <div
        className={`pointer-events-none absolute rounded-full blur-2xl animate-orb-pulse ${HALO_SIZES[size]}`}
        style={{
          background:
            "radial-gradient(circle, rgb(var(--zyrion-primary) / 0.48) 0%, rgb(var(--zyrion-secondary) / 0.28) 52%, transparent 76%)",
        }}
      />

      {/* Soft Ground Contact Shadow & Caustic */}
      {size !== "sm" && (
        <div
          className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 w-[72%] h-3 rounded-full blur-md"
          style={{
            background:
              "radial-gradient(ellipse at center, rgb(var(--zyrion-primary) / 0.42) 0%, rgba(0, 0, 0, 0.72) 72%, transparent 100%)",
          }}
        />
      )}

      {/* Interactive + Floating 3D Planet Sphere & Orbital Ring Assembly */}
      <div
        className="relative animate-orb-float transition-transform duration-200 ease-out"
        style={{ transform: planetTransform, transformStyle: "preserve-3d" }}
      >
        <div className="relative zyrion-orb-planet-3d" style={{ transformStyle: "preserve-3d" }}>
          {/* LAYER 1: Back Orbital Ring (behind glass sphere) */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center transition-transform duration-200 ease-out"
            style={{ transform: backRingTransform, transformStyle: "preserve-3d" }}
          >
            <svg
              viewBox="0 0 180 180"
              className="h-[162%] w-[162%] shrink-0 overflow-visible"
              aria-hidden="true"
            >
            <defs>
              <linearGradient id={`backRingGrad-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.6" />
                <stop offset="50%" stopColor="rgb(var(--zyrion-secondary))" stopOpacity="0.35" />
                <stop offset="100%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0.85" />
              </linearGradient>
            </defs>
            <g transform="rotate(-22 90 90)">
              {/* Outer glass ring glow */}
              <path
                d="M 10 90 A 80 24 0 0 1 170 90"
                fill="none"
                stroke={`url(#backRingGrad-${uid})`}
                strokeWidth="4.2"
                strokeLinecap="round"
                opacity="0.55"
              />
              {/* Crisp orbital rim line */}
              <path
                d="M 10 90 A 80 24 0 0 1 170 90"
                fill="none"
                stroke="rgb(var(--zyrion-accent))"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.78"
              />
              {/* Upper-right shoulder starlight flare */}
              <g transform="translate(148.5, 73.6)">
                <circle r="4.5" fill="rgb(var(--zyrion-accent))" opacity="0.55" />
                <path
                  d="M0 -7 L1 -1 L7 0 L1 1 L0 7 L-1 1 L-7 0 L-1 -1 Z"
                  fill="rgba(255,255,255,0.95)"
                />
              </g>
            </g>
            </svg>
          </div>

          {/* LAYER 2: Main 3D Crystal Glass Sphere */}
          <div
            className={`relative rounded-full overflow-hidden ${SPHERE_SIZES[size]}`}
            style={{
              transformStyle: "preserve-3d",
              background:
                "radial-gradient(circle at 46% 45%, rgb(var(--zyrion-bg) / 0.92) 0%, rgb(var(--zyrion-bg) / 0.78) 38%, rgb(var(--zyrion-secondary) / 0.5) 65%, rgb(var(--zyrion-primary) / 0.88) 86%, rgb(var(--zyrion-accent) / 0.98) 100%)",
              boxShadow: [
                "inset 0 0 22px 2px rgb(var(--zyrion-primary) / 0.68)",
                "inset 5px 6px 14px rgba(255, 255, 255, 0.45)",
                "inset -6px -7px 18px rgb(var(--zyrion-accent) / 0.58)",
                "inset 0 -10px 22px rgba(0, 0, 0, 0.5)",
                "0 8px 28px -4px rgb(var(--zyrion-primary) / 0.52)",
                "0 0 18px -2px rgb(var(--zyrion-secondary) / 0.35)",
              ].join(", "),
            }}
          >
            {/* Slowly Rotating Fresnel Glass Sheen */}
            <div
              className="pointer-events-none absolute -inset-[1px] rounded-full zyrion-orb-slow-spin opacity-70"
              style={{
                background:
                  "conic-gradient(from 0deg, transparent 0deg, rgb(var(--zyrion-accent) / 0.8) 52deg, transparent 120deg, rgb(var(--zyrion-primary) / 0.6) 210deg, transparent 285deg)",
                WebkitMask:
                  "radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 1px))",
                mask: "radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 1px))",
              }}
            />

            {/* Internal Glass Ribbons, Specular Gloss & Caustic Reflections */}
            <div
              className="pointer-events-none absolute inset-0 rounded-full transition-transform duration-200 ease-out"
              style={{ transform: specularShift }}
            >
              <svg
                viewBox="0 0 120 120"
                className="h-full w-full rounded-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`topArc-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgba(255, 255, 255, 0.94)" />
                    <stop offset="45%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0" />
                  </linearGradient>

                  <linearGradient id={`swirl-${uid}`} x1="0%" y1="15%" x2="100%" y2="85%">
                    <stop offset="0%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.45" />
                    <stop offset="50%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="rgb(var(--zyrion-secondary))" stopOpacity="0.05" />
                  </linearGradient>

                  <linearGradient id={`bottomRim-${uid}`} x1="15%" y1="15%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0" />
                    <stop offset="52%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.65" />
                    <stop offset="84%" stopColor="rgba(255, 255, 255, 0.95)" />
                    <stop offset="100%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.75" />
                  </linearGradient>

                  <radialGradient id={`softShine-${uid}`} cx="28%" cy="22%" r="36%">
                    <stop offset="0%" stopColor="rgba(255, 255, 255, 0.85)" />
                    <stop offset="45%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0" />
                  </radialGradient>

                  <radialGradient id={`lowerCaustic-${uid}`} cx="72%" cy="80%" r="42%">
                    <stop offset="0%" stopColor="rgba(255, 255, 255, 0.45)" />
                    <stop offset="35%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.58" />
                    <stop offset="70%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Slowly Rotating Internal Swirling Glass Bands */}
                <g className="zyrion-orb-slow-spin" style={{ transformOrigin: "60px 60px", animationDuration: "24s" }}>
                  <path
                    d="M 14 48 C 36 20, 82 18, 108 46 C 84 30, 42 32, 16 60 Z"
                    fill={`url(#swirl-${uid})`}
                  />
                  <path
                    d="M 16 74 C 42 98, 86 98, 108 66 C 84 86, 44 86, 18 66 Z"
                    fill={`url(#swirl-${uid})`}
                    opacity="0.85"
                  />
                  {/* Starlight dust specks */}
                  <circle cx="34" cy="84" r="1.1" fill="rgba(255,255,255,0.85)" />
                  <circle cx="42" cy="91" r="0.8" fill="rgb(var(--zyrion-accent))" />
                  <circle cx="88" cy="33" r="0.9" fill="rgba(255,255,255,0.75)" />
                </g>

                {/* Studio Softbox Highlight & Lower Caustic */}
                <circle cx="60" cy="60" r="57" fill={`url(#softShine-${uid})`} />
                <circle cx="60" cy="60" r="56" fill={`url(#lowerCaustic-${uid})`} />

                {/* Top-Left Curved Specular Glass Highlight */}
                <path
                  d="M 16 54 C 18 24, 42 10, 70 12 C 49 18, 28 33, 21 56 Z"
                  fill={`url(#topArc-${uid})`}
                  opacity="0.95"
                />
                <path
                  d="M 26 24 A 45 45 0 0 1 62 11"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.9)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />

                {/* Bottom-Right Fresnel Rim Glow Crescent */}
                <path
                  d="M 54 110 A 50 50 0 0 0 109 62"
                  fill="none"
                  stroke={`url(#bottomRim-${uid})`}
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />

                {/* Crisp Outer Glass Fresnel Ring */}
                <circle
                  cx="60"
                  cy="60"
                  r="58.5"
                  fill="none"
                  stroke="rgb(var(--zyrion-accent) / 0.6)"
                  strokeWidth="1.1"
                />
              </svg>
            </div>

            {/* LAYER 3A: Floating 3D Luna Crescent Moon */}
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center transition-transform duration-200 ease-out"
              style={{ transform: moonParallax, transformStyle: "preserve-3d" }}
            >
              <svg
                viewBox="0 0 120 120"
                className="h-full w-full"
                style={{
                  filter:
                    "drop-shadow(0 0 9px rgb(var(--zyrion-accent) / 0.85)) drop-shadow(0 0 4px rgba(255,255,255,0.6))",
                }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`moonGrad-${uid}`} x1="15%" y1="10%" x2="95%" y2="95%">
                    <stop offset="0%" stopColor="rgba(255, 255, 255, 0.98)" />
                    <stop offset="48%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.95" />
                    <stop offset="100%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0.88" />
                  </linearGradient>
                </defs>
                {/* Luminous Luna Crescent */}
                <path
                  d="M 66 32 C 42 36, 30 57, 38 77 C 46 93, 70 96, 86 82 C 69 89, 53 82, 48 67 C 43 52, 51 38, 66 32 Z"
                  fill={`url(#moonGrad-${uid})`}
                />
                {/* Crisp Inner Specular Crescent Rim */}
                <path
                  d="M 56 35 C 40 44, 36 63, 44 77 C 50 86, 61 90, 72 88"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.9)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity="0.85"
                />
              </svg>
            </div>

            {/* LAYER 3B: Slowly Rotating 3D Nova 4-Point Star inside Crescent */}
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center transition-transform duration-200 ease-out"
              style={{ transform: starParallax, transformStyle: "preserve-3d" }}
            >
              <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
                <g
                  className="zyrion-orb-emblem-3d"
                  style={{
                    transformOrigin: "70px 60px",
                    filter:
                      "drop-shadow(0 0 8px rgba(255,255,255,0.95)) drop-shadow(0 0 12px rgb(var(--zyrion-accent) / 0.9))",
                  }}
                >
                  {/* Vertical & horizontal star flare beams */}
                  <line
                    x1="70"
                    y1="40"
                    x2="70"
                    y2="80"
                    stroke="rgba(255,255,255,0.55)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  <line
                    x1="50"
                    y1="60"
                    x2="90"
                    y2="60"
                    stroke="rgba(255,255,255,0.55)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  {/* Luminous 4-Point Nova Star */}
                  <path
                    d="M 70 43 C 71.4 54.6 75.4 58.6 87 60 C 75.4 61.4 71.4 65.4 70 77 C 68.6 65.4 64.6 61.4 53 60 C 64.6 58.6 68.6 54.6 70 43 Z"
                    fill="rgb(var(--zyrion-text))"
                    stroke="rgba(255,255,255,0.95)"
                    strokeWidth="0.8"
                    strokeLinejoin="round"
                  />
                  <circle cx="70" cy="60" r="3" fill="rgba(255,255,255,0.98)" />
                </g>
              </svg>
            </div>
          </div>

          {/* LAYER 4: Front Orbital Ring (passes across front of glass sphere) */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center transition-transform duration-200 ease-out"
            style={{ transform: frontRingTransform, transformStyle: "preserve-3d" }}
          >
            <svg
              viewBox="0 0 180 180"
              className="h-[162%] w-[162%] shrink-0 overflow-visible"
              aria-hidden="true"
            >
            <defs>
              <linearGradient id={`frontRingGrad-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.85" />
                <stop offset="35%" stopColor="rgba(255, 255, 255, 0.96)" />
                <stop offset="68%" stopColor="rgb(var(--zyrion-primary))" stopOpacity="0.95" />
                <stop offset="100%" stopColor="rgb(var(--zyrion-accent))" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <g transform="rotate(-22 90 90)">
              {/* Outer soft aura of front orbital band */}
              <path
                d="M 170 90 A 80 24 0 0 1 10 90"
                fill="none"
                stroke="rgb(var(--zyrion-primary))"
                strokeWidth="5.5"
                strokeLinecap="round"
                opacity="0.45"
              />
              {/* Bright crystalline orbital band */}
              <path
                d="M 170 90 A 80 24 0 0 1 10 90"
                fill="none"
                stroke={`url(#frontRingGrad-${uid})`}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              {/* Lower-left crisp light glint on front ring */}
              <g transform="translate(31, 106.2)">
                <circle r="3.2" fill="rgb(var(--zyrion-accent))" opacity="0.65" />
                <path
                  d="M0 -5 L0.8 -0.8 L5 0 L0.8 0.8 L0 5 L-0.8 0.8 L-5 0 L-0.8 -0.8 Z"
                  fill="rgba(255,255,255,0.95)"
                />
              </g>
            </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};
