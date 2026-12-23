import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'var(--brand-primary)',
          hover: 'var(--brand-primary-hover)',
          dark: 'var(--brand-primary-hover)',
          secondary: 'var(--brand-secondary)',
        },
        surface: {
          DEFAULT: 'var(--surface-bg)',
          hover: '#efefef',
        },
        footer: {
          DEFAULT: '#32373c',
          dark: '#212121',
        },
        ink: {
          heading: '#242424',
          title: '#333333',
          body: '#777777',
          muted: '#898989',
        },
        line: {
          DEFAULT: '#d5d8dc',
          light: '#dedede',
        },
        star: '#eabe12',
      },
      maxWidth: {
        store: '1280px',
      },
      borderRadius: {
        card: '8px',
        pill: '35px',
      },
      fontFamily: {
        sans: ['IRANSansX', 'Tahoma', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
