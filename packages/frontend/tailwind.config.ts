import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        background: "#0a0a0f",
        surface: "#12121a",
        border: "#1e1e2e",
        primary: {
          DEFAULT: "#6366f1",
          hover: "#818cf8",
          light: "#a5b4fc",
          dark: "#4f46e5",
        },
        accent: {
          DEFAULT: "#22d3ee",
          hover: "#67e8f9",
          light: "#a5f3fc",
          dark: "#06b6d4",
        },
        muted: "#71717a",
        danger: "#ef4444",
        success: "#22c55e",
        warning: "#f59e0b",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
