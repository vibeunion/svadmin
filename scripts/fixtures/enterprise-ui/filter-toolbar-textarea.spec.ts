import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

test.use({ locale: 'zh-CN' });

test('FilterToolbar and Textarea localize zh-CN defaults, fire onClear, and honor HTML maxlength', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  const directory = resolve(process.cwd(), 'docs/pr-evidence/pr-filter-toolbar-textarea-i18n');
  mkdirSync(directory, { recursive: true });

  await page.goto('/?view=filter-toolbar-textarea');

  const searchInput = page.getByRole('searchbox', { name: '搜索' });
  await expect(searchInput).toBeVisible();
  await expect(searchInput).toHaveValue('FA-26-0001');
  await expect(page.getByRole('button', { name: '筛选' })).toBeVisible();

  const clearSearchBtn = page.getByRole('button', { name: '清除搜索' });
  await expect(clearSearchBtn).toBeVisible();
  await clearSearchBtn.click();
  await expect(searchInput).toHaveValue('');
  await expect(page.getByTestId('clear-count')).toContainText('已触发清除次数：1');

  await page.getByRole('button', { name: '恢复示例关键词' }).click();
  await expect(searchInput).toHaveValue('FA-26-0001');

  const limitNodes = page.locator('[data-slot="textarea-word-limit"]');
  await expect(limitNodes.nth(0)).toHaveText('20 / 20');
  await expect(limitNodes.nth(0)).toHaveAttribute('data-limit-state', 'error');
  await expect(limitNodes.nth(1)).toHaveText('9 / 100');

  const clearTextareaBtns = page.locator('.svadmin-textarea-clear');
  await expect(clearTextareaBtns).toHaveCount(2);
  await expect(clearTextareaBtns.nth(0)).toHaveAttribute('aria-label', '清空输入');
  await expect(clearTextareaBtns.nth(1)).toHaveAttribute('aria-label', '清空输入');

  await page.locator('textarea').nth(0).focus();
  await expect(page.getByRole('button', { name: '清空输入' })).toBeVisible();

  for (const viewport of [{ width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
    expect(overflow).toBe(0);
    await page.screenshot({
      path: resolve(directory, `${viewport.width}x${viewport.height}.png`),
    });
  }

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
