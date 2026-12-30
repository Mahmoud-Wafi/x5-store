import type { Config } from "tailwindcss";

// هوية هادية: حبر #252832 + أرضية #F7F7F5 + لمسة واحدة slate (#596A7C).
// الأصفر الأصلي #F3C045 بقى حصريًا للـ"5" في اللوجو (Logo.tsx بيكتبه حرفيًا). مفيش سطح أصفر في الواجهة.
const navy = {
  50: "#F0F0F3", 100: "#D6D7DD", 200: "#BCBDC7", 300: "#A1A2B0", 400: "#858698",
  500: "#686980", 600: "#464763", 700: "#3A3B55", 800: "#2F3046", 900: "#252832",
};
// اسم قديم: الدرجات دلوقتي رمادي بارد هادي (مش أصفر). الجديد يستخدم `accent` أو `neutral`.
const yellow = {
  50: "#F7F7F5", 100: "#F0F1F2", 200: "#E5E6E8", 300: "#D9DBDE", 400: "#C9CCD1",
  500: "#AEB2B9", 600: "#8A8E96", 700: "#686C74", 800: "#4A4D55", 900: "#252832",
};
const accent = {
  50: "#F1F3F5", 100: "#E3E7EB", 200: "#C9D1D8", 300: "#A5B1BD", 400: "#7D8D9D",
  500: "#596A7C", 600: "#4B5A6B", 700: "#3E4B5A", 800: "#323C48", 900: "#272F38",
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
        navy, yellow, accent, neutral,
        // أسماء قديمة لسه مستخدمة في الأدمن
        brand: { navy: navy[600], yellow: yellow[400], ink: navy[900] },
        success: { bg: "#E7F5EC", fg: "#16663A", DEFAULT: "#1F8A4C" },
        warning: { bg: "#FDF3DC", fg: "#7A5212", DEFAULT: "#B7791F" },
        danger: { bg: "#FDECEC", fg: "#9B1C1C", DEFAULT: "#C53030" },
        info: { bg: "#E8F1FB", fg: "#1E4E8C", DEFAULT: "#2B6CB0" },
        page: "#F7F7F5",
        surface: { DEFAULT: "#FFFFFF", muted: "#F0F1F2", sunken: "#E5E6E8" },
        line: { DEFAULT: "#E5E6E8", strong: "#C9CCD1", control: "#85859A" },
        ink: { DEFAULT: "#202127", muted: "#686C74", subtle: "#70747C" },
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
        // مقياس مضغوط: الكروت والصور 8، الحقول والزراير 6، الدايرة للنقط والأيقونات بس
        xs: "2px", sm: "4px", DEFAULT: "6px", md: "6px", lg: "8px", xl: "8px", "2xl": "12px",
      },
      boxShadow: {
        xs: "0 1px 1px rgb(32 33 39 / 0.04)",
        sm: "0 1px 2px rgb(32 33 39 / 0.06)",
        card: "0 1px 2px rgb(32 33 39 / 0.05)",
        md: "0 4px 12px -4px rgb(32 33 39 / 0.14)",
        lift: "0 8px 20px -8px rgb(32 33 39 / 0.18)",
        focus: "0 0 0 2px #FFFFFF, 0 0 0 4px #252832",
        "focus-dark": "0 0 0 2px #252832, 0 0 0 4px #FFFFFF",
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
