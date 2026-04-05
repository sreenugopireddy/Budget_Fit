/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#CCFF00',
        secondary: '#4F46E5',
        background: '#0A0A0A',
        surface: '#1C1C1E',
        accent: '#22C55E',
        danger: '#FF453A',
        slate: '#8E8E93'
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
