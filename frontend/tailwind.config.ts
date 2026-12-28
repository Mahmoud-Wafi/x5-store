import type { Config } from "tailwindcss";

// ألوان البراند الأصلية محفوظة بنفس الـhex: navy-600 = #464763، yellow-400 = #F3C045، navy-900 = #232438 (الحبر)
const navy = {
  50: "#F0F0F3", 100: "#D6D7DD", 200: "#BCBDC7", 300: "#A1A2B0", 400: "#858698",
  500: "#686980", 600: "#464763", 700: "#3A3B55", 800: "#2F3046", 900: "#232438",
};
const yellow = {
  50: "#FEFAF0", 100: "#FCEDC9", 200: "#F9DFA1", 300: "#F6D176", 400: "#F3C045",
  500: "#D1A437", 600: "#AF8829", 700: "#8E6B1C", 800: "#6C4F0E", 900: "#4A3300",
};
const neutral = {
  0: "#FFFFFF", 50: "#F8F8FA", 100: "#F0F0F4", 200: "#E3E3EA", 300: "#CFCFD9",
  400: "#A5A5B5", 500: "#6B6B7E", 600: "#5F5F72", 700: "#484858", 800: "#32323F", 900: "#232438",
};

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy, yellow, neutral,
        // أسماء قديمة لسه مستخدمة في الأدمن
        brand: { navy: navy[600], yellow: yellow[400], ink: navy[900] },
        success: { bg: "#E7F5EC", fg: "#16663A", DEFAULT: "#1F8A4C" },
        warning: { bg: "#FDF3DC", fg: "#7A5212", DEFAULT: "#B7791F" },
        danger: { bg: "#FDECEC", fg: "#9B1C1C", DEFAULT: "#C53030" },
        info: { bg: "#E8F1FB", fg: "#1E4E8C", DEFAULT: "#2B6CB0" },
        surface: { DEFAULT: "#FFFFFF", muted: "#FAF9F6", sunken: neutral[100] },
        line: { DEFAULT: "#E8E8EE", strong: "#B5B5C6", control: "#85859A" },
        ink: { DEFAULT: navy[900], muted: neutral[600], subtle: neutral[500] },
      },
      fontFamily: {
        display: ["var(--font-alexandria)", "system-ui", "sans-serif"],
        body: ["var(--font-plex)", "system-ui", "sans-serif"],
      },
      // مقاسات الخط بارتفاع سطر مناسب للعربي: النص 1.75، العناوين 1.25–1.35، الكبير مضغوط
      fontSize: {
        caption: ["0.8125rem", { lineHeight: "1.6" }],
        sm: ["0.9375rem", { lineHeight: "1.7" }],
        base: ["1rem", { lineHeight: "1.75" }],
        lg: ["1.125rem", { lineHeight: "1.7" }],
        xl: ["1.25rem", { lineHeight: "1.5" }],
        "2xl": ["1.5rem", { lineHeight: "1.35" }],
        "3xl": ["1.875rem", { lineHeight: "1.3" }],
        "4xl": ["2.25rem", { lineHeight: "1.25" }],
        "display-sm": ["clamp(2rem, 1.4rem + 2.4vw, 2.75rem)", { lineHeight: "1.15" }],
        display: ["clamp(2.5rem, 1.6rem + 3.6vw, 3.75rem)", { lineHeight: "1.1" }],
        "display-lg": ["clamp(3rem, 1.8rem + 5vw, 5rem)", { lineHeight: "1.05" }],
      },
      letterSpacing: { normal: "0", tight: "0", wide: "0", wider: "0", widest: "0" }, // العربي مبيتباعدش أبدًا
      spacing: { section: "var(--section-y)", "tabbar": "4rem" },
      borderRadius: {
        xs: "4px", sm: "6px", DEFAULT: "8px", md: "10px", lg: "14px", xl: "18px", "2xl": "24px",
      },
      boxShadow: {
        xs: "0 1px 2px rgb(35 36 56 / 0.04)",
        sm: "0 1px 3px rgb(35 36 56 / 0.06), 0 1px 2px rgb(35 36 56 / 0.04)",
        card: "0 10px 30px -12px rgb(35 36 56 / 0.14), 0 2px 6px rgb(35 36 56 / 0.04)",
        md: "0 16px 40px -12px rgb(35 36 56 / 0.22), 0 4px 10px rgb(35 36 56 / 0.06)",
        lift: "0 20px 44px -16px rgb(35 36 56 / 0.24)",
        focus: "0 0 0 3px #FFFFFF, 0 0 0 5px #464763",
        "focus-dark": "0 0 0 3px #232438, 0 0 0 5px #F3C045",
      },
      zIndex: { base: "0", raised: "10", header: "40", tabbar: "45", scrim: "50", sheet: "60", toast: "80" },
      maxWidth: { shell: "80rem", prose: "42rem", narrow: "64rem" },
      transitionTimingFunction: {
        out: "var(--ease-out)", "in-out": "var(--ease-in-out)", spring: "var(--ease-spring)",
      },
      transitionDuration: { fast: "160ms", base: "240ms", slow: "400ms" },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(-100%)" } }, // RTL: الشيمر ماشي من اليمين لليسار
      },
      animation: { shimmer: "shimmer 1.6s var(--ease-in-out) infinite" },
    },
  },
  plugins: [],
};
export default config;
