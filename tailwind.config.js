/**
 * @format
 * @type {import('tailwindcss').Config}
 */

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        steelTeal: {
          DEFAULT: "#578088",
          light: "#6c99a2",
          dark: "#45676e",
        },
        dolphinGray: {
          DEFAULT: "#74948C",
          light: "#8faea6",
          dark: "#5a7870",
        },
        frenchBeige: {
          DEFAULT: "#CFB580",
          light: "#e0c997",
          dark: "#b59b67",
        },
        milkChocolate: {
          DEFAULT: "#864E3E",
          light: "#a16453",
          dark: "#6c3b2d",
        },
        copperRed: {
          DEFAULT: "#CA7C4C",
          light: "#d99060",
          dark: "#b06537",
        },
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
        serif: ["Playfair Display", "serif"],
      },
      animation: {
        "pulse-glow": "pulse-glow 2s infinite",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { opacity: "0.3" },
          "50%": { opacity: "0.7" },
        },
      },
    },
  },
  plugins: [],
};
