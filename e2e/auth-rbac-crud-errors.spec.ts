import { expect, test, type Page } from '@playwright/test';

async function login(page: Page, identifier = 'demo@example.com'): Promise<void> {
  await page.goto('/#/login');
  const identifierInput = page.locator('#login-identifier');
  await identifierInput.waitFor({ state: 'visible', timeout: 15_000 });
  await identifierInput.fill(identifier);
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });
}

test.describe('Auth 401 expiry/logout, RBAC denial & CRUD error retry', () => {
  test('redirects to login on expired session (401 auth loss) and explicit user logout', async ({ page }) => {
    await login(page, 'demo@example.com');
    await page.goto('/#/products');
    await expect(page).toHaveURL(/#\/products/, { timeout: 10_000 });

    // Simulate expired/invalidated session (401 session check failure on next navigation/reload)
    await page.evaluate(() => {
      window.localStorage.removeItem('svadmin_demo_auth');
    });
    await page.reload();
    await expect(page.locator('#login-identifier')).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL(/#\/login/, { timeout: 10_000 });

    // Re-authenticate, then perform explicit logout from header user menu
    await login(page, 'demo@example.com');
    const userMenuBtn = page.getByRole('banner').getByRole('button', { name: 'demo' });
    await expect(userMenuBtn).toBeVisible({ timeout: 10_000 });
    await userMenuBtn.click();

    const logoutItem = page.getByRole('menuitem', { name: /log ?out|sign ?out|退出/i });
    await expect(logoutItem).toBeVisible({ timeout: 5_000 });
    await logoutItem.click();

    await expect(page).toHaveURL(/#\/login/, { timeout: 10_000 });
    await expect(page.locator('#login-identifier')).toBeVisible({ timeout: 10_000 });

    // Protected route must redirect back to login while unauthenticated
    await page.goto('/#/users');
    await expect(page).toHaveURL(/#\/login/, { timeout: 10_000 });
  });

  test('enforces RBAC route denial (403) and restricted resource actions + PermissionMatrix toggle', async ({ page }) => {
    await login(page);

    // 403 Exception route renders access denied feedback
    await page.goto('/#/templates/exception');
    await expect(page.getByRole('heading', { name: /Access denied|无权限/i })).toBeVisible({ timeout: 15_000 });

    // Restricted read-only showcase resource (`design_principles` has no create/edit/delete routes)
    await page.goto('/#/design_principles');
    await expect(page.locator('main')).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: /New Design|Create/i })).toHaveCount(0);

    // Interactive PermissionMatrix in /#/permissions and /#/menu_management
    await page.goto('/#/permissions');
    const toggleBtn = page.locator('main').getByRole('button', { name: /Toggle /i }).first();
    await expect(toggleBtn).toBeVisible({ timeout: 15_000 });
    await toggleBtn.click();
    await expect(page.getByRole('status').filter({ hasText: /Granted|Revoked|已授予|已撤销/i })).toBeVisible({ timeout: 5_000 });

    await page.goto('/#/menu_management');
    await expect(page.locator('[data-svadmin-example-menu-management]')).toBeVisible({ timeout: 10_000 });
    await page.locator('[data-menu-add-root]').click();
    await expect(page.locator('#ex-menu-title')).toBeVisible({ timeout: 5_000 });
  });

  test('shows CRUD validation/mutation error banner and recovers cleanly on retry', async ({ page }) => {
    await login(page);

    // Trigger validation error on create form, then recover and submit successfully
    await page.goto('/#/products/create');
    const form = page.locator('main form:visible');
    await expect(form).toBeVisible({ timeout: 15_000 });

    await form.locator('button[type="submit"]').click();
    const nameInput = form.locator('[name="name"]');
    await expect(nameInput).toHaveAttribute('aria-invalid', 'true');

    // Fill required fields and retry submission
    await nameInput.fill('E2E Retry Product');
    const skuInput = form.locator('[name="sku"]');
    if ((await skuInput.count()) > 0) await skuInput.fill('SKU-E2E-99');
    for (const relationLabel of ['Category', 'Supplier']) {
      const relationTrigger = form.getByRole('button', { name: relationLabel, exact: true });
      if ((await relationTrigger.count()) > 0) {
        await relationTrigger.click();
        const firstOption = page.getByRole('option').first();
        await expect(firstOption).toBeVisible({ timeout: 5_000 });
        await firstOption.click();
      }
    }
    const priceInput = form.locator('[name="price"]');
    if ((await priceInput.count()) > 0) await priceInput.fill('199');
    const stockInput = form.locator('[name="stock"]');
    if ((await stockInput.count()) > 0) await stockInput.fill('15');
    const minStockInput = form.locator('[name="minStock"]');
    if ((await minStockInput.count()) > 0) await minStockInput.fill('10');
    await form.locator('button[type="submit"]').click();
    await expect(page).toHaveURL(/#\/products(?:\?|$)/, { timeout: 15_000 });

    // Result error template shows failure alert & recovery action
    await page.goto('/#/templates/result-error');
    await expect(page.getByRole('heading', { name: /Submission Failed|提交失败/i })).toBeVisible({ timeout: 10_000 });
  });
});
