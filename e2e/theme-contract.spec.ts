import { expect, test } from '@playwright/test';

test('dark color-scheme contract works without JavaScript and keeps switch hit area', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.documentElement.dataset.colorScheme = 'dark';
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div id="theme-probe" style="padding:24px;background:var(--background);color:var(--foreground)">
        <button class="svadmin-button svadmin-button--default svadmin-button-size--default">Probe</button>
        <input class="svadmin-input" aria-label="Probe input" />
        <button role="switch" class="svadmin-switch group/switch relative inline-flex h-[var(--svadmin-switch-height)] w-[var(--svadmin-switch-width)] before:content-[''] before:absolute before:inset-[calc(-1*var(--svadmin-switch-hit-area))] before:rounded-full shrink-0 cursor-pointer items-center rounded-full border-0 p-0" data-state="checked" aria-label="Probe switch">
          <span class="svadmin-switch-thumb pointer-events-none absolute"></span>
        </button>
      </div>`,
    );
  });

  const probe = page.locator('#theme-probe');
  await expect(probe).toBeVisible();
  // 十六进制颜色不区分大小写，生产 CSS 压缩器可能统一输出小写。
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--background').trim().toLowerCase())).toBe('#17171a');

  const switchBox = await probe.getByRole('switch').boundingBox();
  expect(switchBox?.width).toBe(40);
  expect(switchBox?.height).toBe(24);
  const hitArea = await probe.getByRole('switch').evaluate((element) => getComputedStyle(element, '::before').inset);
  expect(hitArea).toBe('-8px');

  await page.screenshot({ path: testInfo.outputPath('dark-color-scheme-contract.png'), animations: 'disabled' });
});
