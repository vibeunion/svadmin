import { expect, test, type Page } from '@playwright/test';

async function login(page: Page): Promise<void> {
  await page.goto('/#/login');
  const identifierInput = page.locator('#login-identifier');
  await identifierInput.waitFor({ state: 'visible', timeout: 15_000 });
  await identifierInput.fill('demo@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });
}

async function selectLocale(page: Page, optionPattern: RegExp): Promise<void> {
  const menu = page.getByRole('menu');
  if (!(await menu.isVisible())) {
    const localeBtn = page.getByRole('button', { name: /Switch Language|切换语言|تغيير اللغة/i });
    await expect(localeBtn).toBeVisible({ timeout: 10_000 });
    await localeBtn.click();
    await expect(menu).toBeVisible({ timeout: 5_000 });
  }
  await page.getByRole('menuitem', { name: optionPattern }).click();
}

test.describe('DX Interactive Workflows', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('switches locale EN -> ZH -> AR with RTL layout verification', async ({ page }) => {
    // EN -> ZH
    await selectLocale(page, /简体中文/);
    await expect.poll(() => page.evaluate(() => document.documentElement.lang)).toBe('zh-CN');
    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe('ltr');
    await expect(page.getByText(/运营首页|工作台/).filter({ visible: true }).first()).toBeVisible({ timeout: 10_000 });

    // ZH -> AR (RTL)
    await selectLocale(page, /العربية/);
    await expect.poll(() => page.evaluate(() => document.documentElement.lang)).toBe('ar-EG');
    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe('rtl');
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).direction)).toBe('rtl');
    await expect.poll(() => page.evaluate(() => {
      const shell = document.querySelector('[data-svadmin-layout]') ?? document.body;
      return getComputedStyle(shell).direction;
    })).toBe('rtl');

    // Restore EN (LTR)
    await selectLocale(page, /^English$/);
    await expect.poll(() => page.evaluate(() => document.documentElement.lang)).toBe('en');
    await expect.poll(() => page.evaluate(() => document.documentElement.dir)).toBe('ltr');
    if (await page.getByRole('menu').isVisible()) {
      await page.keyboard.press('Escape');
    }
  });

  test('opens CommandPalette via Ctrl/Cmd+K shortcut and navigates to route', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const searchBtn = page.getByRole('button', { name: /Search|搜索/i });
    await expect(searchBtn).toBeVisible({ timeout: 10_000 });

    const dialog = page.getByRole('dialog');
    await expect(async () => {
      await page.locator('main, [data-svadmin-main]').first().click({ position: { x: 20, y: 20 } });
      await page.keyboard.press('ControlOrMeta+KeyK');
      await expect(dialog).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
    const searchInput = dialog.locator('input').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill('Products');

    const productsOption = dialog
      .locator('[role="option"]')
      .filter({ hasNotText: /Ask AI|询问 AI/i })
      .filter({ hasText: /Products|商品/i })
      .first();
    await expect(productsOption).toBeVisible({ timeout: 5_000 });
    await productsOption.click();
    await expect(page).toHaveURL(/#\/products(?:\?|$)/, { timeout: 10_000 });
    expect(errors).toEqual([]);
  });

  test('triggers LockScreen via topbar lock control and handles unlock interaction', async ({ page }) => {
    const lockTrigger = page.getByRole('button', { name: /Lock Screen|锁屏/i });
    await expect(lockTrigger).toBeVisible({ timeout: 10_000 });
    await lockTrigger.click();

    const lockModal = page.locator('[data-svadmin-component="lock-screen"]');
    await expect(lockModal).toBeVisible({ timeout: 10_000 });

    const unlockBtn = lockModal.getByRole('button', { name: /Unlock|解锁/i });
    const pwdInput = lockModal.locator('input[type="password"], input[type="text"]').first();

    // Empty submit shows validation feedback
    await unlockBtn.click();
    await expect(lockModal).toContainText(/password|密码/i);

    // Entering credentials triggers host verification (stays locked if host omits onUnlock)
    await pwdInput.fill('demo');
    await unlockBtn.click();
    await expect.poll(async () => {
      const stillLocked = await lockModal.isVisible();
      if (!stillLocked) return 'unlocked';
      const txt = (await lockModal.textContent()) ?? '';
      return /error|incorrect|wrong|错误/i.test(txt) ? 'rejected' : 'pending';
    }).toMatch(/unlocked|rejected/);
  });

  test('toggles DevTools drawer open, switches panels, and closes cleanly', async ({ page }) => {
    test.skip(Boolean(process.env.CI), 'DevTools is tree-shaken out of production preview builds in CI (DEV === false)');
    const footer = page.locator('footer, [role="contentinfo"]').first();
    await footer.waitFor({ state: 'visible', timeout: 10_000 });
    const devToolsTrigger = footer.getByRole('button', { name: /DevTools|开发者工具/i }).first();
    await expect(devToolsTrigger).toBeVisible({ timeout: 10_000 });
    await devToolsTrigger.click();

    const container = page
      .locator('.svadmin-devtools-container, div.fixed.bottom-0')
      .filter({ has: page.getByRole('tab', { name: /State|状态/i }) })
      .first();
    await expect(container).toBeVisible({ timeout: 10_000 });

    const routeTab = container.getByRole('tab', { name: /Route|路由/i });
    await expect(routeTab).toBeVisible({ timeout: 5_000 });
    await routeTab.click();
    await expect(routeTab).toHaveAttribute('aria-selected', 'true');

    const closeBtn = container.getByRole('button', { name: /Close|关闭/i }).first();
    await closeBtn.click();
    await expect(container).toBeHidden({ timeout: 5_000 });
  });
});
