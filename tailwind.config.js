/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx,html}"],
  theme: {
    extend: {
      animation: {
        glow: "glow 2.5s ease-in-out infinite alternate",
        'text-glow': 'textGlow 3s ease-in-out infinite alternate',
        'fade-rise': 'fadeRise 1.6s ease-out both',
        'fade-rise-slow': 'fadeRise 2.2s ease-out both',
        darkFade: 'darkFade 6s ease-in-out infinite',
        glitchRise: 'glitchRise 0.7s ease-out both, glitchPulse 3s infinite',
      },
      keyframes: {
        glow: {
          '0%': { textShadow: '0 0 5px #88cc00, 0 0 10px #88cc00' },
          '100%': { textShadow: '0 0 20px #88cc00, 0 0 30px #88cc00' },
        },
        textGlow: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '100% 50%' },
        },
        fadeRise: {
          '0%': { opacity: 0, transform: 'translateY(40px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        darkFade: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        animation: {
    'pulse-slow': 'pulse 2.5s infinite',
  },
        glitchRise: {
          '0%': { opacity: 0, transform: 'scale(0.6) translateY(80px)' },
          '60%': { opacity: 1, transform: 'scale(1.05) translateY(-8px)' },
          '100%': { transform: 'scale(1) translateY(0)' },
        },
        glitchPulse: {
          '0%, 100%': {
            filter: 'drop-shadow(0 0 2px #88cc00) drop-shadow(0 0 4px #88cc00)',
          },
          '50%': {
            filter: 'drop-shadow(0 0 4px #88cc00) drop-shadow(0 0 10px #88cc00)',
          },
        },
      },
      backgroundSize: {
        '200': '200% 200%',
      },
    },
    
  },
  plugins: [],
};
