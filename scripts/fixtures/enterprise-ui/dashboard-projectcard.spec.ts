import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

test.use({ locale: 'zh-CN' });

test('DashboardPage forwards eyebrow/toolbar and ProjectCard localizes status & progress', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  const directory = resolve(process.cwd(), 'docs/pr-evidence/pr-dashboard-projectcard-i18n');
  mkdirSync(directory, { recursive: true });

  await page.goto('/?view=dashboard-projectcard');

  await expect(page.getByText('SUPACLOUD WORKSPACE')).toBeVisible();
  await expect(page.locator('[data-svadmin-dashboard-toolbar]')).toBeVisible();
  await expect(page.getByText('进行中')).toBeVisible();
  await expect(page.getByText('已暂停')).toBeVisible();
  await expect(page.getByText('进度').first()).toBeVisible();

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
