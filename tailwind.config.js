export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Zyrouter palette (spec aerospace)
        canvas: "#070B14",
        chrome: "#0A0F1C",
        panel: "#0E1626",
        elev: "#141F36",
        hair: "#1E2B45",
        hairHi: "#2E446E",
        rule: "#162033",
        hover: "#131D31",
        blue: "#2563EB",
        blue2: "#3B82F6",
        cyan: "#38BDF8",
        amber: "#F59E0B",
        ok: "#10B981",
        okText: "#34D399",
        ink: "#F8FAFC",
        mute: "#8B9BB4",
        micro: "#5A6B89",
        // kompat lama
        surface: "#0E1626",
        line: "#1E2B45",
        accent: "#3B82F6",
        accent2: "#38BDF8",
        deep: "#1D4ED8",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      keyframes: {
        marquee: {
          from: { transform: "translate3d(0,0,0)" },
          to: { transform: "translate3d(-50%,0,0)" },
        },
        ripple: {
          from: { transform: "scale(0)", opacity: "0.55" },
          to: { transform: "scale(2.6)", opacity: "0" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        pulseDot: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.35", transform: "scale(0.82)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        spinSlow: { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        marquee: "marquee 26s linear infinite",
        ripple: "ripple 620ms ease-out forwards",
        shimmer: "shimmer 1.6s infinite",
        "pulse-dot": "pulseDot 2.2s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "spin-slow": "spinSlow 18s linear infinite",
      },
    },
  },
  plugins: [],
};
