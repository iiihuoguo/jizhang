/** @type {import('tailwindcss').Config} */

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['Nunito', 'sans-serif'],
        body: ['Quicksand', 'sans-serif'],
      },
      colors: {
        mint: {
          50: '#F0FBF7',
          100: '#D4F4E8',
          200: '#98D8C8',
          300: '#6BC8B4',
          400: '#4AB8A0',
          500: '#3A9E8A',
        },
        cream: {
          50: '#FFFDF8',
          100: '#FFF8F0',
          200: '#FFEEDD',
        },
        coral: {
          100: '#FFD9D9',
          200: '#F7A9A8',
          300: '#F08080',
        },
        lemon: {
          100: '#FFF4B8',
          200: '#FFE566',
          300: '#FFD93D',
        },
        skycute: {
          100: '#D6F1FF',
          200: '#7FD4FF',
          300: '#5BC0EB',
        },
        grape: {
          100: '#E8D5F5',
          200: '#C79FDD',
          300: '#9B6BBB',
        },
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      },
      boxShadow: {
        'cute': '0 4px 20px rgba(152, 216, 200, 0.25)',
        'cute-lg': '0 8px 32px rgba(152, 216, 200, 0.35)',
        'cute-hover': '0 12px 40px rgba(152, 216, 200, 0.45)',
      },
      animation: {
        'bounce-slow': 'bounce 2s infinite',
        'float': 'float 3s ease-in-out infinite',
        'wiggle': 'wiggle 1s ease-in-out infinite',
        'pop': 'pop 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'fade-in': 'fadeIn 0.5s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'shake': 'shake 0.5s ease-in-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        pop: {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '50%': { transform: 'scale(1.05)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-5px)' },
          '75%': { transform: 'translateX(5px)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
};
