/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Text"',
          '"SF Pro Display"',
          '"Inter"',
          "system-ui",
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          '"SF Mono"',
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        charcoal: {
          950: "#0D0E10",
          900: "#121316",
          850: "#18191D",
          800: "#1F2127",
          700: "#2A2D35",
          600: "#383C47",
        },
        role: {
          init: "#38BDF8",
          guard: "#FBBF24",
          update: "#34D399",
          ret: "#C084FC",
        },
      },
    },
  },
  plugins: [],
};
