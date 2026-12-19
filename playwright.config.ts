import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testIgnore: /visual-regression\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(process.env['PLAYWRIGHT_SINGLE_PROCESS'] === '1'
          ? { launchOptions: { args: ['--single-process', '--no-zygote', '--no-proxy-server'] } }
          : {}),
      },
    },
  ],
  webServer: {
    command: process.env.CI
      ? 'bun run build:example && bun run --cwd example preview --host 127.0.0.1 --port 5173 --strictPort'
      : 'bun run dev',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
