import { expect, test, type Locator, type Page } from '@playwright/test';

interface VisualRoute {
  readonly name: string;
  readonly hashPath: string;
  readonly readySelector: string;
  readonly requiresAuth?: boolean;
}

const ROUTES: readonly VisualRoute[] = [
  {
    name: 'login',
    hashPath: '/#/login',
    readySelector: '#login-identifier',
    requiresAuth: false,
  },
  {
    name: 'dashboard',
    hashPath: '/#/',
    readySelector: 'main',
    requiresAuth: true,
  },
  {
    name: 'products-crud',
    hashPath: '/#/products',
    readySelector: 'table, h1, h2',
    requiresAuth: true,
  },
  {
    name: 'workplace',
    hashPath: '/#/templates/workplace',
    readySelector: 'h1, h2',
    requiresAuth: true,
  },
  {
    name: 'analysis-charts',
    hashPath: '/#/templates/analysis',
    readySelector: 'svg',
    requiresAuth: true,
  },
  {
    name: 'search-table',
    hashPath: '/#/templates/search-table',
    readySelector: 'table',
    requiresAuth: true,
  },
  {
    name: 'basic-form',
    hashPath: '/#/templates/basic-form',
    readySelector: 'form',
    requiresAuth: true,
  },
  {
    name: 'step-form',
    hashPath: '/#/templates/step-form',
    readySelector: 'h1',
    requiresAuth: true,
  },
];

const COLOR_SCHEMES = ['light', 'dark'] as const;

async function login(page: Page): Promise<void> {
  await page.goto('/#/login');
  const identifier = page.locator('#login-identifier');
  await identifier.waitFor({ state: 'visible', timeout: 20_000 });
  await identifier.fill('demo@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });
}

async function applyColorScheme(page: Page, scheme: 'light' | 'dark'): Promise<void> {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
  await page.addInitScript((mode) => {
    window.localStorage.setItem('svadmin-theme', mode);
    document.documentElement.dataset['colorScheme'] = mode;
  }, scheme);
}

async function stabilizePage(page: Page): Promise<Locator[]> {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
        transition-delay: 0s !important;
        caret-color: transparent !important;
      }
    `,
  });
  await page.evaluate(async () => {
    if ('fonts' in document) {
      await document.fonts.ready;
    }
  });
  return [
    page.locator('time'),
    page.locator('[data-testid="live-clock"]'),
    page.locator('[data-timestamp]'),
  ];
}

test.describe('Visual regression snapshots', () => {
  for (const scheme of COLOR_SCHEMES) {
    test.describe(`${scheme} scheme`, () => {
      test.beforeEach(async ({ page }) => {
        await applyColorScheme(page, scheme);
      });

      for (const route of ROUTES) {
        test(`captures deterministic ${scheme} snapshot for ${route.name}`, async ({ page }) => {
          if (route.requiresAuth) {
            await login(page);
          }

          await page.goto(route.hashPath);
          await page.evaluate((mode) => {
            window.localStorage.setItem('svadmin-theme', mode);
            document.documentElement.dataset['colorScheme'] = mode;
            document.documentElement.classList.toggle('dark', mode === 'dark');
            document.documentElement.classList.toggle('light', mode === 'light');
            document.documentElement.classList.toggle('svadmin-theme-dark', mode === 'dark');
            document.documentElement.classList.toggle('svadmin-theme-light', mode === 'light');
            document.documentElement.style.colorScheme = mode;
          }, scheme);

          await page.locator(route.readySelector).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 25_000 });
          await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
          const mask = await stabilizePage(page);

          await expect(page).toHaveScreenshot(`${route.name}-${scheme}.png`, {
            animations: 'disabled',
            fullPage: false,
            mask,
          });
        });
      }
    });
  }
});
