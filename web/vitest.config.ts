import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov', 'cobertura'],
      exclude: [
        'node_modules/',
        'build/',
        '*.config.ts',
        '*.config.js',
        'vitest.setup.ts',
        'types/',
        '**/*.d.ts',
        '**/*.test.ts',
        '**/*.test.tsx',
        '.react-router/**', // Exclure les fichiers générés par React Router
        '**/.react-router/**', // Patterns alternatifs
        '**/+types/**', // Fichiers de types auto-générés
        '**/types.ts', // Fichiers de définitions de types uniquement
        'app/types/**', // Fichiers de types (interfaces TypeScript uniquement)
        'server.js', // Serveur de dev
        '**/*.mjs', // Fichiers de test .mjs
        'test-*.mjs', // Fichiers de test
        '**/testHelpers.ts', // Utilitaires de test
      ],
    },
    exclude: [
      'node_modules',
      'build',
      'public',
      '.react-router',
    ],
  },
});
