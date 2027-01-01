import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const config = [
  {
    ignores: [
      '.next/**',
      'out/**',
      'build/**',
      'dist/**',
      'next-env.d.ts',
      'e2e/**',
      'playwright.config.*',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  ...nextVitals.map((entry) => ({
    ...entry,
    settings: {
      ...(entry.settings || {}),
      next: {
        ...((entry.settings || {}).next || {}),
        rootDir: __dirname,
      },
    },
  })),
  ...nextTs,
  {
    // Legacy storefront components follow classic React effect patterns prior to React 19 compiler rules.
    // Keep correctness rules (rules-of-hooks, unused-vars, etc.) strict errors while surfacing compiler hints as warnings.
    rules: {
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      '@next/next/no-html-link-for-pages': 'warn',
    },
  },
];

export default config;
