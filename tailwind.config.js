/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand: deep ink-blue. Bukan "AI blue" (#3B82F6) — lebih dalam, sedikit indigo
        brand: {
          50:  "#eef2ff",
          100: "#dbe3ff",
          200: "#b8c8ff",
          300: "#8ba1ff",
          400: "#5b76f5",
          500: "#3b56e0",
          600: "#2a40bd",
          700: "#223294",
          800: "#1c2873",
          900: "#152055",
          950: "#0d1437",
        },
        // Aksen: raspberry/coral, bukan bright red. Untuk destructive & state selesai
        accent: {
          50:  "#fff1f3",
          100: "#ffe1e6",
          200: "#ffc6cf",
          300: "#ff97a8",
          400: "#f45b76",
          500: "#dc2c4f",
          600: "#bb1438",
          700: "#990e2e",
          800: "#7d0e2a",
          900: "#5a0a1f",
        },
        // Netral: warm-leaning off-white tinted dengan sedikit chroma ke brand hue (250 = blue)
        ink: {
          900: "#0f1426",
          800: "#1c2236",
          700: "#2d3447",
          600: "#4a5266",
          500: "#6b7385",
          400: "#8b93a5",
          300: "#aab1c2",
          200: "#cdd2de",
          100: "#e6e9f0",
          50:  "#f3f5f9",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      fontSize: {
        // Fixed rem scale (per product register: no fluid clamp)
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
        xs:    ["0.75rem",   { lineHeight: "1.125rem" }],
        sm:    ["0.8125rem", { lineHeight: "1.25rem" }],
        base:  ["0.875rem",  { lineHeight: "1.375rem" }],
        md:    ["0.9375rem", { lineHeight: "1.5rem" }],
        lg:    ["1.0625rem", { lineHeight: "1.625rem" }],
        xl:    ["1.25rem",   { lineHeight: "1.75rem" }],
        "2xl": ["1.5rem",    { lineHeight: "1.875rem" }],
        "3xl": ["1.875rem",  { lineHeight: "2.125rem" }],
        "4xl": ["2.25rem",   { lineHeight: "2.5rem" }],
      },
      borderRadius: {
        sm: "0.375rem",
        DEFAULT: "0.5rem",
        md: "0.625rem",
        lg: "0.75rem",
        xl: "1rem",
        "2xl": "1.25rem",
      },
      boxShadow: {
        // Subtle, single-layer, no blue-tint haze
        card: "0 1px 2px rgb(15 20 38 / 0.04), 0 1px 1px rgb(15 20 38 / 0.03)",
        pop:  "0 8px 24px -8px rgb(15 20 38 / 0.18), 0 2px 4px rgb(15 20 38 / 0.05)",
      },
      transitionTimingFunction: {
        // ease-out-quint
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};
