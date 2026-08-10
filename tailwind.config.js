/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        arcade: ['"Press Start 2P"', 'monospace'],
        pixel: ['"VT323"', 'monospace'],
        orbitron: ['"Orbitron"', 'sans-serif'],
        chakra: ['"Chakra Petch"', 'sans-serif']
      },
      colors: {
        neon: {
          pink: '#ff007f',
          cyan: '#00f3ff',
          purple: '#b026ff',
          yellow: '#ffe600',
          green: '#00ff66',
          orange: '#ff6600'
        }
      },
      boxShadow: {
        'neon-pink': '0 0 15px rgba(255, 0, 127, 0.6), 0 0 30px rgba(255, 0, 127, 0.4)',
        'neon-cyan': '0 0 15px rgba(0, 243, 255, 0.6), 0 0 30px rgba(0, 243, 255, 0.4)',
        'neon-purple': '0 0 15px rgba(176, 38, 255, 0.6), 0 0 30px rgba(176, 38, 255, 0.4)',
        'crt-glow': 'inset 0 0 80px rgba(0, 243, 255, 0.15), 0 0 40px rgba(0, 0, 0, 0.8)'
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s infinite alternate',
        'marquee': 'marquee 15s linear infinite',
        'scanline': 'scanline 8s linear infinite',
        'float': 'float 3s ease-in-out infinite'
      },
      keyframes: {
        pulseGlow: {
          '0%': { filter: 'drop-shadow(0 0 2px rgba(0,243,255,0.7)) drop-shadow(0 0 10px rgba(0,243,255,0.4))' },
          '100%': { filter: 'drop-shadow(0 0 8px rgba(255,0,127,0.9)) drop-shadow(0 0 20px rgba(255,0,127,0.6))' }
        },
        marquee: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(-100%)' }
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' }
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' }
        }
      }
    },
  },
  plugins: [],
}
