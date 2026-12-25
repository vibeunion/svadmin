import { test, expect } from '@playwright/test';

async function login(page: import('@playwright/test').Page) {
  await page.goto('/#/login');
  await page.locator('#login-identifier').fill('admin@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 10000 });
}

async function openRecords(page: import('@playwright/test').Page) {
  const target = page
    .locator(
      '[data-svadmin-list-page]:visible, [data-domain-record-toggle]:visible, [data-operations-record-toggle]:visible, [data-user-record-toggle]:visible',
    )
    .first();
  await target.waitFor({ state: 'visible', timeout: 15000 });
  if (await target.evaluate((el) => el.hasAttribute('data-svadmin-list-page'))) {
    return;
  }
  if ((await target.getAttribute('aria-expanded')) !== 'true') {
    await target.click();
  }
  await expect(target).toHaveAttribute('aria-expanded', 'true');
}

test.describe('Edit form persistence', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('persists the latest value after rapid edits', async ({ page }) => {
    await page.goto('/#/products');
    await openRecords(page);
    await expect(page.locator('table:visible tbody tr:visible').first()).toBeVisible({ timeout: 10000 });

    const editButton = page.locator('table:visible tbody tr:visible').first().locator('[data-slot="row-actions"]').getByRole('button', { name: /^(edit|编辑)$/i });
    await expect(editButton).toBeVisible({ timeout: 5000 });
    await editButton.click();
    await expect(page).toHaveURL(/#\/products\/edit\//, { timeout: 5000 });

    const nameInput = page.getByRole('textbox', { name: /^Name\b/ });
    await expect(nameInput).toBeVisible({ timeout: 10000 });
    await nameInput.fill('Race Condition Payload 1');
    await nameInput.fill('Race Condition Payload 2');

    await page.getByRole('button', { name: /save/i }).click();
    await expect(page).toHaveURL(/#\/products(?:\?|$)/, { timeout: 10000 });
    await openRecords(page);
    await expect(page.locator('table:visible').getByText('Race Condition Payload 2', { exact: true })).toBeVisible({ timeout: 10000 });
  });
});
