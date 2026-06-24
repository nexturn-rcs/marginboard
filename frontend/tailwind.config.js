/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        line: "#d9e1ea",
        panel: "#ffffff",
        mist: "#f5f7fa",
        teal: {
          600: "#0f766e",
          700: "#0f625b",
        },
      },
      boxShadow: {
        soft: "0 12px 30px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};
