import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#12161F",
        surface: "#1B212D",
        border: "#262C3A",
        text: "#EDEFF4",
        muted: "#9AA3B5",
        focus: "#F5B544",
        "short-break": "#5EC8B0",
        "long-break": "#8FA3FF",
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "sans-serif"],
        sans: ['"DM Sans"', "sans-serif"],
      },
    },
  },
} satisfies Config;