import { defineConfig, devices } from '@playwright/test';

// Run by scripts/verify-package.mjs, which starts each consumer app and
// passes its address in SMOKE_URL. The same spec runs against every app.
export default defineConfig({
  testDir: './browser',
  reporter: 'list',
  retries: 0,
  use: {
    baseURL: process.env.SMOKE_URL ?? 'http://localhost:4173',
    ...devices['Desktop Chrome'],
  },
});
