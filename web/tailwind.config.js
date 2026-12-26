/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0B0D10",
        layer: "#11141A",
        layer2: "#171B23",
        line: "#232936",
        ink: "#E9ECF3",
        dim: "#98A0B3",
        faint: "#6B7385",
        brand: "#5B8CFF",
        brandSoft: "#18233C",
        accent: "#9B6BFF",
      },
      fontFamily: {
        sans: ["'IBM Plex Sans Arabic'", "Inter", "system-ui", "sans-serif"],
        latin: ["Inter", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      boxShadow: {
        soft: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 32px -12px rgba(0,0,0,0.6)",
        glow: "0 0 0 1px rgba(91,140,255,0.35), 0 8px 30px -10px rgba(91,140,255,0.45)",
      },
      keyframes: {
        rise: { "0%": { opacity: "0", transform: "translateY(6px)" }, "100%": { opacity: "1", transform: "none" } },
        pulseDot: { "0%,80%,100%": { opacity: "0.25", transform: "scale(0.85)" }, "40%": { opacity: "1", transform: "scale(1)" } },
      },
      animation: {
        rise: "rise 180ms ease-out both",
        pulseDot: "pulseDot 1.2s infinite ease-in-out",
      },
    },
  },
  plugins: [],
};
