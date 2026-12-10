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
    readySelector: 'h1, h2',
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
    name: 'analysis-multi-charts',
    hashPath: '/#/templates/analysis-multi',
    readySelector: 'svg',
    requiresAuth: true,
  },
  {
    name: 'search-table',
    hashPath: '/#/templates/search-table',
    readySelector: 'table, [data-svadmin-component="AutoTable"]',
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

const EXTENDED_PRO_ROUTES: readonly VisualRoute[] = [
  {
    name: 'advanced-detail',
    hashPath: '/#/templates/advanced-detail',
    readySelector: 'h1, h2',
    requiresAuth: true,
  },
  {
    name: 'monitor',
    hashPath: '/#/templates/monitor',
    readySelector: 'h1, h2, svg',
    requiresAuth: true,
  },
  {
    name: 'advanced-form',
    hashPath: '/#/templates/advanced-form',
    readySelector: 'form',
    requiresAuth: true,
  },
  {
    name: 'card-list',
    hashPath: '/#/templates/card-list',
    readySelector: 'h1, h2',
    requiresAuth: true,
  },
];

const ALL_ROUTES: readonly VisualRoute[] = [...ROUTES, ...EXTENDED_PRO_ROUTES];

function pickRoutes(names: readonly string[]): readonly VisualRoute[] {
  return ALL_ROUTES.filter((route) => names.includes(route.name));
}

const MOBILE_ROUTES: readonly VisualRoute[] = pickRoutes([
  'login',
  'dashboard',
  'workplace',
  'search-table',
  'basic-form',
  'advanced-detail',
]);

const RTL_ROUTES: readonly VisualRoute[] = pickRoutes([
  'dashboard',
  'workplace',
  'search-table',
  'basic-form',
  'advanced-detail',
]);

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

async function applyDocumentScheme(page: Page, scheme: 'light' | 'dark'): Promise<void> {
  await page.evaluate((mode) => {
    window.localStorage.setItem('svadmin-theme', mode);
    document.documentElement.dataset['colorScheme'] = mode;
    document.documentElement.classList.toggle('dark', mode === 'dark');
    document.documentElement.classList.toggle('light', mode === 'light');
    document.documentElement.classList.toggle('svadmin-theme-dark', mode === 'dark');
    document.documentElement.classList.toggle('svadmin-theme-light', mode === 'light');
    document.documentElement.style.colorScheme = mode;
  }, scheme);
}

async function stabilizePage(page: Page): Promise<Locator[]> {
  await page.waitForFunction(
    () => {
      const loadingBusy = document.querySelectorAll('[aria-busy="true"]').length;
      if (loadingBusy > 0) return false;
      const bodyText = document.body?.innerText ?? '';
      return !/\bLoading(?:\.\.\.|…)|Loading assistant/i.test(bodyText);
    },
    undefined,
    { timeout: 10_000 },
  ).catch(() => undefined);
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
          await applyDocumentScheme(page, scheme);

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

      for (const route of EXTENDED_PRO_ROUTES) {
        test(`verifies ${scheme} Pro template visual integrity for ${route.name}`, async ({ page }) => {
          await login(page);
          await page.goto(route.hashPath);
          await applyDocumentScheme(page, scheme);

          await page.locator(route.readySelector).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 25_000 });
          await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
          const mask = await stabilizePage(page);

          const layoutBox = await page.locator('main').first().boundingBox();
          expect(layoutBox && layoutBox.width > 0 && layoutBox.height > 0).toBe(true);
          await expect(page).toHaveScreenshot(`${route.name}-${scheme}.png`, {
            animations: 'disabled',
            fullPage: false,
            mask,
          });
        });
      }
    });
  }

  test.describe('mobile viewport (390x844)', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test.beforeEach(async ({ page }) => {
      await applyColorScheme(page, 'light');
    });

    for (const route of MOBILE_ROUTES) {
      test(`renders ${route.name} cleanly at 390x844 without horizontal overflow`, async ({ page }) => {
        if (route.requiresAuth) {
          await login(page);
        }

        await page.goto(route.hashPath);
        await applyDocumentScheme(page, 'light');

        await page.locator(route.readySelector).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 25_000 });
        await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
        const mask = await stabilizePage(page);

        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 2);

        await expect(page).toHaveScreenshot(`${route.name}-mobile-390x844.png`, {
          animations: 'disabled',
          fullPage: false,
          mask,
        });
      });
    }
  });

  test.describe('RTL (ar-EG) layout', () => {
    test.beforeEach(async ({ page }) => {
      await applyColorScheme(page, 'light');
      await page.addInitScript(() => {
        window.localStorage.setItem('svadmin-locale', 'ar-EG');
        document.documentElement.lang = 'ar-EG';
        document.documentElement.dir = 'rtl';
      });
    });

    for (const route of RTL_ROUTES) {
      test(`renders ${route.name} in RTL ar-EG layout`, async ({ page }) => {
        await login(page);
        await page.goto(route.hashPath);
        await applyDocumentScheme(page, 'light');
        await page.evaluate(() => {
          window.localStorage.setItem('svadmin-locale', 'ar-EG');
          document.documentElement.lang = 'ar-EG';
          document.documentElement.dir = 'rtl';
        });

        await page.locator(route.readySelector).filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 25_000 });
        await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
        const mask = await stabilizePage(page);

        const rtlState = await page.evaluate(() => ({
          dir: document.documentElement.dir,
          lang: document.documentElement.lang,
          computedDirection: getComputedStyle(document.documentElement).direction,
        }));
        expect(rtlState.dir).toBe('rtl');
        expect(rtlState.lang).toBe('ar-EG');
        expect(rtlState.computedDirection).toBe('rtl');

        await expect(page).toHaveScreenshot(`${route.name}-rtl-ar-EG.png`, {
          animations: 'disabled',
          fullPage: false,
          mask,
        });
      });
    }
  });

  test.describe('open overlay & BI chart states', () => {
    test.beforeEach(async ({ page }) => {
      await applyColorScheme(page, 'light');
      await login(page);
    });

    test('captures open CommandPalette overlay snapshot', async ({ page }) => {
      await page.goto('/#/');
      await applyDocumentScheme(page, 'light');
      await page.locator('h1, h2').first().waitFor({ state: 'visible', timeout: 20_000 });
      await page.keyboard.press('ControlOrMeta+KeyK');
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible({ timeout: 10_000 });
      const mask = await stabilizePage(page);
      await expect(page).toHaveScreenshot('overlay-command-palette-light.png', {
        animations: 'disabled',
        fullPage: false,
        mask,
      });
    });

    test('captures open MenuManagement drawer overlay snapshot', async ({ page }) => {
      await page.goto('/#/menu_management');
      await applyDocumentScheme(page, 'light');
      await page.locator('[data-svadmin-example-menu-management]').waitFor({ state: 'visible', timeout: 20_000 });
      await page.locator('[data-menu-add-root]').click();
      await page.locator('#ex-menu-title').waitFor({ state: 'visible', timeout: 10_000 });
      const mask = await stabilizePage(page);
      await expect(page).toHaveScreenshot('overlay-menu-drawer-light.png', {
        animations: 'disabled',
        fullPage: false,
        mask,
      });
    });
  });

  test.describe('Pro surface modes & split login', () => {
    test('captures split dark-carousel LoginTemplate snapshot', async ({ page }) => {
      await applyColorScheme(page, 'light');
      await login(page);
      await page.goto('/#/templates/login');
      await applyDocumentScheme(page, 'light');
      await page.locator('[data-svadmin-login-brand][data-hero-theme="dark-carousel"]').waitFor({ state: 'visible', timeout: 20_000 });
      const mask = await stabilizePage(page);
      await expect(page).toHaveScreenshot('login-template-dark-carousel-light.png', {
        animations: 'disabled',
        fullPage: false,
        mask,
      });
    });

    for (const scheme of COLOR_SCHEMES) {
      test(`captures Pro carded workspace snapshot (${scheme})`, async ({ page }) => {
        await applyColorScheme(page, scheme);
        await login(page);
        await page.goto('/#/templates/workplace');
        await applyDocumentScheme(page, scheme);
        await page.evaluate(() => {
          document.documentElement.dataset['svadminSurfaceStyle'] = 'carded';
        });
        await page.locator('h1, h2').filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 25_000 });
        const mask = await stabilizePage(page);
        await expect(page).toHaveScreenshot(`workplace-carded-${scheme}.png`, {
          animations: 'disabled',
          fullPage: false,
          mask,
        });
      });
    }
  });
});
