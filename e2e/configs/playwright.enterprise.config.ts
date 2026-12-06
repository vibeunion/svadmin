import { resolve } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const repoRoot = resolve(import.meta.dirname, '../..');

export default defineConfig({
  testDir: resolve(repoRoot, 'scripts/fixtures/enterprise-ui'),
  testMatch: 'browser.spec.ts',
  outputDir: resolve(repoRoot, 'test-results/enterprise/browser'),
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: 2,
  reporter: [['list'], ['json', { outputFile: resolve(repoRoot, 'test-results/enterprise/browser-results.json') }]],
  use: { baseURL: 'http://127.0.0.1:4187', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'bun run vite preview --config scripts/fixtures/enterprise-ui/vite.config.ts',
    cwd: repoRoot,
    url: 'http://127.0.0.1:4187',
    reuseExistingServer: !process.env['CI'],
    timeout: 120000,
  },
});
