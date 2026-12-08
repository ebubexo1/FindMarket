import type { Config } from "tailwindcss";

/**
 * FindMarket design system.
 *
 * The palette is still monochrome at heart. Colour is reserved for meaning:
 * `accent` for focus and selection, `fresh` / `warn` for the seven-day clock.
 * Every token is a CSS variable so light and dark appearance switch together.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        "surface-2": "rgb(var(--surface-2) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        "ink-2": "rgb(var(--ink-2) / <alpha-value>)",
        "ink-3": "rgb(var(--ink-3) / <alpha-value>)",
        accent: "rgb(var(--accent) / <alpha-value>)",
        fresh: "rgb(var(--fresh) / <alpha-value>)",
        warn: "rgb(var(--warn) / <alpha-value>)",
        invert: "rgb(var(--invert) / <alpha-value>)",
        "on-invert": "rgb(var(--on-invert) / <alpha-value>)",
      },
      borderColor: {
        DEFAULT: "rgb(var(--ink-3))",
      },
      borderRadius: {
        field: "14px",
        card: "18px",
        panel: "28px",
        pill: "999px",
      },
      fontFamily: {
        sans: [
          "var(--font-body)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        display: [
          "var(--font-display)",
          "var(--font-body)",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
      },
      fontSize: {
        "2xs": ["11px", { lineHeight: "15px" }],
        xs: ["12px", { lineHeight: "17px" }],
        sm: ["14px", { lineHeight: "21px" }],
        base: ["16px", { lineHeight: "26px" }],
        lg: ["18px", { lineHeight: "28px" }],
        xl: ["20px", { lineHeight: "28px" }],
        "2xl": ["24px", { lineHeight: "30px" }],
        "3xl": ["30px", { lineHeight: "34px" }],
        "4xl": ["36px", { lineHeight: "40px" }],
        "5xl": ["48px", { lineHeight: "50px" }],
        "6xl": ["60px", { lineHeight: "60px" }],
        "7xl": ["72px", { lineHeight: "70px" }],
      },
      letterSpacing: {
        label: "0.12em",
        tight: "-0.022em",
        tighter: "-0.04em",
      },
      maxWidth: {
        page: "1160px",
      },
      minHeight: {
        tap: "44px",
      },
      minWidth: {
        tap: "44px",
      },
      boxShadow: {
        card: "0 1px 2px rgb(0 0 0 / 0.04), 0 10px 30px -18px rgb(0 0 0 / 0.18)",
        lift: "0 2px 6px rgb(0 0 0 / 0.05), 0 24px 48px -24px rgb(0 0 0 / 0.28)",
        float: "0 1px 0 rgb(255 255 255 / 0.55) inset, 0 18px 50px -24px rgb(0 0 0 / 0.35)",
      },
      backgroundImage: {
        "grid-lines":
          "linear-gradient(to right, rgb(var(--ink-3) / 0.55) 1px, transparent 1px), linear-gradient(to bottom, rgb(var(--ink-3) / 0.55) 1px, transparent 1px)",
        "fade-x":
          "linear-gradient(to right, transparent, rgb(var(--bg)) 8%, rgb(var(--bg)) 92%, transparent)",
      },
      backgroundSize: {
        grid: "28px 28px",
      },
      keyframes: {
        "rise-in": {
          "0%": { opacity: "0", transform: "translateY(18px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "scale-in": {
          "0%": { opacity: "0", transform: "scale(0.96)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "slide-in": {
          "0%": { opacity: "0", transform: "translateX(16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        breathe: {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.35)" },
        },
      },
      animation: {
        "rise-in": "rise-in 700ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 500ms ease-out both",
        "scale-in": "scale-in 500ms cubic-bezier(0.22, 1, 0.36, 1) both",
        "slide-in": "slide-in 450ms cubic-bezier(0.22, 1, 0.36, 1) both",
        marquee: "marquee 60s linear infinite",
        breathe: "breathe 3.2s ease-in-out infinite",
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(0.22, 1, 0.36, 1)",
        smooth: "cubic-bezier(0.2, 0.7, 0.2, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
