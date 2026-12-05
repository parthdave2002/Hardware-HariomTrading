import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        porcelain: "#FFFFFF",
        enamel: { DEFAULT: "#243E32", dark: "#1B3026", light: "#EAF0EA" },
        brass: { DEFAULT: "#98563D", dark: "#7A4533" },
        ink: "#262824",
        chrome: "#E7E7E2",
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
