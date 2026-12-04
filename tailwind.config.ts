import type { Config } from 'tailwindcss';
export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: { extend: { colors: { navy: '#050914' } } },
  plugins: [],
} satisfies Config;
