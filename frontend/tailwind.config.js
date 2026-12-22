/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: 'rgb(var(--rgb-burgundy) / <alpha-value>)',
          dark: 'rgb(var(--rgb-burgundy-dark) / <alpha-value>)',
          light: '#B62A44',
          50: '#FDF2F4',
          100: '#FCE4E9',
        },
        ivory: {
          DEFAULT: 'rgb(var(--rgb-ivory) / <alpha-value>)',
          dark: '#EFECE5',
          card: '#F2ECE4',
        },
        charcoal: {
          DEFAULT: 'rgb(var(--rgb-charcoal) / <alpha-value>)',
          deep: '#151515',
          soft: '#353535',
        },
        softgray: '#EAE8E4',
        ink: '#252525',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 10px 40px -12px rgba(32, 32, 32, 0.08)',
        'luxury-hover': '0 20px 50px -15px rgba(32, 32, 32, 0.14)',
      },
      letterSpacing: {
        editorial: '0.18em',
        brand: '0.12em',
      },
    },
  },
  plugins: [],
};
