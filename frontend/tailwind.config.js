/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#0B0F17", // Obsidian Void
          surface: "#161E2E", // Deep Slate
          elevated: "#1E293B", // Card Slate
        },
        border: {
          subtle: "#26334D",
          active: "#0EA5E9",
        },
        text: {
          primary: "#F8FAFC",
          secondary: "#94A3B8",
          muted: "#64748B",
        },
        accent: {
          teal: "#0D9488",
          cyan: "#06B6D4",
          coral: "#F97316",
          gold: "#EAB308",
        },
        state: {
          success: "#10B981",
          error: "#EF4444",
        }
      },
      fontFamily: {
        sans: ["Inter", "Plus Jakarta Sans", "system-ui", "sans-serif"],
        display: ["Outfit", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      boxShadow: {
        orb: "0 0 32px -4px rgba(14, 165, 233, 0.35)",
        "orb-active": "0 0 48px 2px rgba(6, 182, 212, 0.55)",
        "card-elevated": "0 10px 25px -5px rgba(0, 0, 0, 0.5)",
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "delta-flash": "flash 1.5s cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        flash: {
          "0%, 100%": { borderColor: "transparent" },
          "50%": { borderColor: "#10B981", boxShadow: "0 0 16px rgba(16, 185, 129, 0.4)" },
        }
      }
    },
  },
  plugins: [],
}
