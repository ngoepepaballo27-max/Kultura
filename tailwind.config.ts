import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        k: {
          bg:      '#0a0a09',
          bg2:     '#111110',
          bg3:     '#1a1a18',
          border:  '#222220',
          border2: '#2e2e2b',
          muted:   '#5a5850',
          sub:     '#8a887f',
          text:    '#e8e6e0',
          accent:  '#c8ff00',
          red:     '#ff3b3b',
          green:   '#00d68f',
          gold:    '#f5a623',
        },
      },
      fontFamily: {
        display: ['var(--font-bebas)', 'sans-serif'],
        mono:    ['var(--font-dm-mono)', 'monospace'],
        body:    ['var(--font-dm-sans)', 'sans-serif'],
      },
      letterSpacing: {
        widest: '0.25em',
      },
    },
  },
  plugins: [],
}

export default config
