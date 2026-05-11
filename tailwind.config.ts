import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b1020",
        panel: "#0f172a",
        accent: "#22d3ee",
        ok: "#34d399",
        warn: "#fbbf24",
        err: "#f87171",
      },
    },
  },
  plugins: [],
};

export default config;
