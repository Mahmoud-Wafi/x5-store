import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { navy: "#464763", yellow: "#F3C045", ink: "#232438" },
      },
      fontFamily: {
        display: ["var(--font-alexandria)", "sans-serif"],
        body: ["var(--font-plex)", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
