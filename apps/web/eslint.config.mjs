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
];

export default config;
