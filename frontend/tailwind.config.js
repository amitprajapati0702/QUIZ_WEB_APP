/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Semantic palette requested by user
        primary: '#0D9488', // Teal
        secondary: '#14B8A6', // Light Teal
        background: '#F1F5F9', // Light Gray
        text: '#1E293B', // Slate
        accent: '#FB923C', // Soft Orange
        // Override common color names used throughout the app to match palette
        blue: {
          DEFAULT: '#0D9488',
          600: '#0D9488'
        },
        indigo: {
          DEFAULT: '#0D9488',
          600: '#0D9488',
          700: '#0D9488'
        },
        green: {
          DEFAULT: '#14B8A6',
          600: '#14B8A6'
        },
        gray: {
          50: '#F1F5F9',
          100: '#F1F5F9',
          200: '#E6EEF0',
          300: '#CBD7DA'
        },
        slate: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          500: '#1E293B'
        }
      }
    },
  },
  plugins: [],
};
