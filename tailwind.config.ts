import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: "#4A7C59",
          dark: "#33583E",
          light: "#E7F0EA"
        },
        warm: {
          paper: "#FBFAF7",
          line: "#E7E3DA",
          ink: "#20231F"
        }
      },
      boxShadow: {
        soft: "0 18px 45px rgba(32, 35, 31, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
