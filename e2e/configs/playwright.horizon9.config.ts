import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const repoRoot = resolve(import.meta.dirname, '../..');
const fixtureDir = resolve(repoRoot, 'scripts/fixtures/horizon9-browser');
const loopbackOrigin = ['http:', '', '127.0.0.1:5199'].join('/');

export default defineConfig({
  testDir: fixtureDir,
  testMatch: 'horizon9-browser.spec.ts',
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: 'line',
  outputDir: resolve(repoRoot, 'test-results/horizon9-browser'),
  use: {
    baseURL: loopbackOrigin,
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'bun x --no-install vite --config scripts/fixtures/horizon9-browser/vite.config.ts',
    cwd: repoRoot,
    url: loopbackOrigin,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
