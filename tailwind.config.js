/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  // The whole site is dark. `dark:` variants follow the `dark` class on <html>, not the OS setting.
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#08080a",
          900: "#0c0c0f",
          850: "#111115",
          800: "#16161b",
          700: "#1e1e25",
          600: "#2a2a33",
        },
        brass: {
          200: "#ecdcb8",
          300: "#e0c793",
          400: "#d2b173",
          500: "#bf9a58",
          600: "#9c7c43",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "ui-serif", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 20px 40px -24px rgba(0,0,0,0.8)",
      },
    },
  },
  plugins: [],
};
