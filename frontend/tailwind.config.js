/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        sentinel: {
          bg: "#07111f",
          panel: "#0d1b2e",
          border: "#1e3a5f",
          accent: "#38bdf8",
          success: "#22c55e",
          warning: "#f59e0b",
          danger: "#ef4444",
        },
      },
      boxShadow: {
        glow: "0 0 36px rgba(56, 189, 248, 0.18)",
      },
    },
  },
  plugins: [],
};
