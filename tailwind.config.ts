// tailwind.config.ts
import type { Config } from 'tailwindcss';
import defaultTheme from 'tailwindcss/defaultTheme';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Playfair Display', 'Georgia', ...defaultTheme.fontFamily.serif],
        sans:    ['DM Sans', 'system-ui', ...defaultTheme.fontFamily.sans],
        mono:    ['JetBrains Mono', ...defaultTheme.fontFamily.mono],
      },
      colors: {
        brand: {
          primary:   '#FD4DA1',
          'primary-hover': '#E03590',
          'primary-light': '#FFF0F8',
          secondary: '#2E5C4E',
          accent:    '#F5B940',
          bg:        '#FAFAF7',
          surface:   '#FFFFFF',
          ink:       '#1A1A18',
          'ink-muted': '#5A5A52',
          'ink-faint': '#ADADAA',
          border:    '#E8E8E4',
          'border-dark': '#C8C8C0',
        },
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
        '4xl': '32px',
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '88': '22rem',
        '100': '25rem',
        '112': '28rem',
        '128': '32rem',
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },
      boxShadow: {
        'card':       '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
        'card-hover': '0 4px 20px rgba(0,0,0,0.10)',
        'brand':      '0 4px 20px rgba(212,64,64,0.3)',
        'brand-lg':   '0 8px 40px rgba(212,64,64,0.35)',
        'green':      '0 4px 20px rgba(46,92,78,0.3)',
      },
      animation: {
        'fade-in-up':     'fade-in-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in':        'fade-in 0.3s ease both',
        'fade-in-down':   'fade-in-down 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-right': 'slide-in-right 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'slide-in-left':  'slide-in-left 0.4s cubic-bezier(0.16, 1, 0.3, 1) both',
        'scale-in':       'scale-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'skeleton':       'skeleton-loading 1.5s ease-in-out infinite',
        'pulse-slow':     'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'bounce-soft':    'bounce-soft 1s ease-in-out infinite',
        'spin-slow':      'spin 3s linear infinite',
      },
      keyframes: {
        'fade-in-up': {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        'fade-in-down': {
          from: { opacity: '0', transform: 'translateY(-16px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-in-right': {
          from: { opacity: '0', transform: 'translateX(40px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-left': {
          from: { opacity: '0', transform: 'translateX(-40px)' },
          to:   { opacity: '1', transform: 'translateX(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to:   { opacity: '1', transform: 'scale(1)' },
        },
        'skeleton-loading': {
          '0%':   { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        },
        'bounce-soft': {
          '0%, 100%': { transform: 'translateY(-4px)' },
          '50%':      { transform: 'translateY(0)' },
        },
      },
      transitionTimingFunction: {
        'out-expo':   'cubic-bezier(0.16, 1, 0.3, 1)',
        'spring':     'cubic-bezier(0.34, 1.56, 0.64, 1)',
        'in-expo':    'cubic-bezier(0.7, 0, 0.84, 0)',
      },
      screens: {
        'xs':    '390px',
        'sm':    '640px',
        'md':    '768px',
        'lg':    '1024px',
        'xl':    '1280px',
        '2xl':   '1536px',
      },
      backgroundImage: {
        'brand-gradient':     'linear-gradient(135deg, #D44040, #F5B940)',
        'brand-gradient-dark':'linear-gradient(135deg, #1A1A18, #2a1010)',
        'green-gradient':     'linear-gradient(135deg, #2E5C4E, #1a3d32)',
      },
      zIndex: {
        '60':  '60',
        '70':  '70',
        '80':  '80',
        '90':  '90',
        '100': '100',
      },
    },
  },
  plugins: [],
};

export default config;
