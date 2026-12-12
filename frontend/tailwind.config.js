/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#16845B',
          hover: '#126E4B',
          light: '#E8F5EE',
        },
        surface: {
          page: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0',
        },
        ink: {
          primary: '#1E293B',
          secondary: '#64748B',
        },
      },
    },
  },
  plugins: [],
};
