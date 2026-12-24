/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          950: '#07060A',
          900: '#0B0A10',
          850: '#100E17',
          800: '#171422',
          750: '#1E1B2C',
          700: '#28243A',
          600: '#38334E',
        },
        brand: {
          purple: '#8B5CF6',
          purpleLight: '#A78BFA',
          purpleDark: '#6D28D9',
          pink: '#EC4899',
          pinkLight: '#F472B6',
          pinkDark: '#BE185D',
          rose: '#F43F5E',
        },
        // Backwards compatibility mappings
        cowboy: {
          dark: '#0B0A10',
          brown: '#171422',
          deep: '#100E17',
          gold: '#EC4899',
          rose: '#8B5CF6',
          beige: '#E2E8F0',
          sand: '#CBD5E1',
          cream: '#F8FAFC',
          light: '#FFFFFF',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        'glow-purple': '0 0 25px -3px rgba(139, 92, 246, 0.45)',
        'glow-pink': '0 0 25px -3px rgba(236, 72, 153, 0.45)',
        'glow-dual': '0 0 35px -5px rgba(139, 92, 246, 0.3), 0 0 35px -5px rgba(236, 72, 153, 0.3)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 4s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        }
      }
    },
  },
  plugins: [],
}
