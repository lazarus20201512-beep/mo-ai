/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        graphite: {
          950: "#08090c",
          900: "#0d0f14",
          800: "#14161d",
          700: "#1c1f28",
          600: "#272b36",
        },
        ink: "#e8eaf0",
        muted: "#8b90a0",
        accent: "#5b8cff",
        accentSoft: "#1b2b52",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "Segoe UI", "Tahoma", "sans-serif"],
      },
    },
  },
  plugins: [],
};
