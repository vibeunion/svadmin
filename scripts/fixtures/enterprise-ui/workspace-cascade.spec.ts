import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

test('WorkspaceLayout keeps two-column desktop layout despite host @layer utilities .grid-cols-1', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  const directory = resolve(process.cwd(), 'docs/pr-evidence/pr-workspace-layout-cascade');
  mkdirSync(directory, { recursive: true });

  await page.goto('/?view=workspace-cascade');

  const columns = page.locator('[data-svadmin-workspace-columns]');
  await expect(columns).toHaveAttribute('data-has-secondary', 'true');

  for (const viewport of [{ width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth));
    expect(overflow).toBe(0);

    const boxes = await page.evaluate(() => {
      const primary = document.querySelector('[data-svadmin-workspace-primary]')?.getBoundingClientRect();
      const secondary = document.querySelector('[data-svadmin-workspace-secondary]')?.getBoundingClientRect();
      return { primary, secondary };
    });
    if (!boxes.primary || !boxes.secondary) {
      throw new Error('Missing workspace primary/secondary bounding rect');
    }
    expect(boxes.secondary.left).toBeGreaterThan(boxes.primary.left);
    expect(Math.abs(boxes.secondary.top - boxes.primary.top)).toBeLessThan(8);

    await page.screenshot({
      path: resolve(directory, `${viewport.width}x${viewport.height}.png`),
    });
  }

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
