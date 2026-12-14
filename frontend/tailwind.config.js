/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        zyrion: {
          bg: "rgb(var(--zyrion-bg) / <alpha-value>)",
          sidebar: "rgb(var(--zyrion-sidebar) / <alpha-value>)",
          panel: "rgb(var(--zyrion-panel) / <alpha-value>)",
          card: "rgb(var(--zyrion-card) / <alpha-value>)",
          primary: "rgb(var(--zyrion-primary) / <alpha-value>)",
          purple: "rgb(var(--zyrion-primary) / <alpha-value>)",
          secondary: "rgb(var(--zyrion-secondary) / <alpha-value>)",
          indigo: "rgb(var(--zyrion-secondary) / <alpha-value>)",
          accent: "rgb(var(--zyrion-accent) / <alpha-value>)",
          violet: "rgb(var(--zyrion-accent) / <alpha-value>)",
          button: "rgb(var(--zyrion-button) / <alpha-value>)",
          buttonText: "rgb(var(--zyrion-button-text) / <alpha-value>)",
          text: "rgb(var(--zyrion-text) / <alpha-value>)",
          muted: "rgb(var(--zyrion-muted) / <alpha-value>)",
          border: "rgb(var(--zyrion-border) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        "glow-purple": "0 0 30px -5px rgb(var(--zyrion-primary) / 0.35)",
        "glow-orb":
          "0 0 80px 10px rgb(var(--zyrion-primary) / 0.32), 0 0 120px 25px rgb(var(--zyrion-secondary) / 0.18)",
        "card-hover": "0 10px 35px -10px rgb(var(--zyrion-primary) / 0.28)",
      },
      animation: {
        "orb-float": "orbFloat 7s ease-in-out infinite",
        "orb-pulse": "orbPulse 4.5s ease-in-out infinite",
        "spin-slow": "spin 16s linear infinite",
      },
      keyframes: {
        orbFloat: {
          "0%, 100%": { transform: "translateY(0px) scale(1)" },
          "50%": { transform: "translateY(-8px) scale(1.03)" },
        },
        orbPulse: {
          "0%, 100%": { opacity: "0.78" },
          "50%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
