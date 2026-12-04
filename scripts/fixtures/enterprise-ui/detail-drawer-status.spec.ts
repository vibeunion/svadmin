import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

test('DetailDrawer renders status, extra and footer in one header without overlapping the close button', async ({ page }) => {
  const directory = resolve(process.cwd(), 'docs/evidence/detail-drawer-status');
  mkdirSync(directory, { recursive: true });
  await page.goto('/?view=detail-drawer-status');
  // Simulate a Tailwind v4 host that defines `.px-6` in `@layer utilities` without `.pr-12`.
  await page.addStyleTag({
    content: '@layer utilities { .px-6 { padding-inline: 1.5rem; } }',
  });
  const dialog = page.getByRole('dialog');
  const extra = dialog.getByText('市场负责人已确认');
  const closeButton = dialog.locator('.svadmin-sheet-close');
  const header = dialog.locator('.svadmin-detail-drawer__header');
  await expect(dialog.getByText('执行中')).toBeVisible();
  await expect(extra).toBeVisible();
  await expect(dialog.getByText('共 3 个项目')).toBeVisible();
  await expect(closeButton).toBeVisible();

  for (const viewport of [{ width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    const paddingRight = await header.evaluate((node) => Number.parseFloat(getComputedStyle(node).paddingRight));
    const extraBox = await extra.boundingBox();
    const closeBox = await closeButton.boundingBox();
    expect(paddingRight).toBeGreaterThanOrEqual(48);
    expect(extraBox).not.toBeNull();
    expect(closeBox).not.toBeNull();
    if (!extraBox || !closeBox) throw new Error('Expected header extra and close button bounding boxes');
    expect(closeBox.x - (extraBox.x + extraBox.width)).toBeGreaterThanOrEqual(8);
    await dialog.screenshot({
      path: resolve(directory, `detail-drawer-status-${viewport.width}x${viewport.height}.png`),
    });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const narrowPaddingRight = await header.evaluate((node) => Number.parseFloat(getComputedStyle(node).paddingRight));
  const narrowExtraBox = await extra.boundingBox();
  const narrowCloseBox = await closeButton.boundingBox();
  expect(narrowPaddingRight).toBeGreaterThanOrEqual(48);
  expect(narrowExtraBox).not.toBeNull();
  expect(narrowCloseBox).not.toBeNull();
  if (!narrowExtraBox || !narrowCloseBox) throw new Error('Expected narrow header extra and close button bounding boxes');
  expect(narrowCloseBox.x - (narrowExtraBox.x + narrowExtraBox.width)).toBeGreaterThanOrEqual(8);
});
