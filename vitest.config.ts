import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => ({
  test: {
    include: ['src/**/*.test.ts', 'tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    environment: 'node',
    env: loadEnv(mode, process.cwd(), ''),
    // Integration tests hanya jalan kalau RUN_INTEGRATION_TESTS=true
    testTimeout: 10000,
  },
  resolve: { alias: { '@': resolve(import.meta.dirname, 'src') } },
}));
