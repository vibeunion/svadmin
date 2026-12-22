import { expect, test } from '@playwright/test';

test.describe('Horizon-9 real-browser Chromium interaction contracts', () => {
  test('1. 5,000-row virtualized TableTransfer maintains bounded DOM row count while scrolling deep into dataset', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 960 });
    await page.goto('/');

    const leftTable = page.locator('table[data-svadmin-component="TableTransfer"][data-direction="left"]');
    await expect(leftTable).toBeVisible();

    const initialRowCount = await leftTable.locator('tr[data-table-transfer-row]').count();
    expect(initialRowCount).toBeGreaterThan(4);
    expect(initialRowCount).toBeLessThan(60);

    const scrollViewport = leftTable.locator('..');
    await scrollViewport.evaluate((el) => {
      el.scrollTop = 54_000;
    });

    await expect(leftTable.locator('tr[data-table-transfer-row="row-1502"]')).toBeVisible();
    const scrolledDomRows = await leftTable.locator('tr[data-table-transfer-row]').count();
    expect(scrolledDomRows).toBeLessThan(60);
  });

  test('2. Anti-tamper Watermark self-heals overlay removal & style hiding via real Chromium MutationObserver and emits onTamper audit events', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 960 });
    await page.goto('/');

    const section = page.getByTestId('section-watermark');
    const wrapper = section.locator('[data-svadmin-watermark-wrapper]');
    await expect(wrapper.locator('[data-svadmin-watermark-overlay="true"]')).toHaveCount(1);

    await wrapper.locator('[data-svadmin-watermark-overlay="true"]').evaluate((el) => {
      (el as HTMLElement).style.setProperty('display', 'none');
    });

    await expect(section.getByTestId('watermark-last-tamper')).toHaveText('attribute-modified');
    const restoredDisplay = await wrapper
      .locator('[data-svadmin-watermark-overlay="true"]')
      .evaluate((el) => getComputedStyle(el).display);
    expect(restoredDisplay).not.toBe('none');

    await wrapper.locator('[data-svadmin-watermark-overlay="true"]').evaluate((el) => {
      el.remove();
    });

    await expect(section.getByTestId('watermark-last-tamper')).toHaveText('removed');
    await expect(wrapper.locator('[data-svadmin-watermark-overlay="true"]')).toHaveCount(1);
    const countText = await section.getByTestId('watermark-tamper-count').textContent();
    expect(Number(countText)).toBeGreaterThanOrEqual(2);
  });

  test('3. Cross-chart syncId mirrors hover crosshair across linked SVG charts, preserves null-gap breaks, and writes back Brush range', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 960 });
    await page.goto('/');

    const primarySvg = page.getByTestId('chart-primary').locator('svg').first();
    const secondarySvg = page.getByTestId('chart-secondary').locator('svg').first();
    await expect(primarySvg).toBeVisible();
    await expect(secondarySvg).toBeVisible();

    const pathD = await primarySvg.locator('path[data-null-gaps="true"]').getAttribute('d');
    expect(pathD).toBeTruthy();
    const moveCommands = (pathD ?? '').match(/M\s/gu) ?? [];
    expect(moveCommands.length).toBeGreaterThanOrEqual(2);

    const box = await primarySvg.boundingBox();
    if (!box) throw new Error('Missing primary chart boundingBox');
    await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.5);

    await expect(primarySvg.locator('line[data-chart-crosshair]')).toHaveCount(1);
    await expect(secondarySvg.locator('line[data-chart-crosshair]')).toHaveCount(1);

    const startX = box.x + box.width * 0.25;
    const endX = box.x + box.width * 0.75;
    const midY = box.y + box.height * 0.5;
    await page.mouse.move(startX, midY);
    await page.mouse.down();
    await page.mouse.move(endX, midY, { steps: 6 });
    await page.mouse.up();

    await expect(page.getByTestId('synced-brush-output')).not.toHaveText('none');
  });

  test('4. TypographyText inline editor guards CJK IME Enter during composition, and SplitGroup pointer drag preserves sum === 1.0000', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 960 });
    await page.goto('/');

    const editHost = page.getByTestId('editable-host');
    await editHost.locator('button, [role="button"]').first().click();
    const input = editHost.locator('textarea, input').first();
    await expect(input).toBeVisible();

    await input.fill('中文输入候选');
    await input.evaluate((el) => {
      el.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: 'zhong' }));
      el.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true }),
      );
    });
    await expect(input).toBeVisible();

    await input.evaluate((el) => {
      el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '中文' }));
    });
    await input.press('Enter');
    await expect(page.getByTestId('editable-value')).toHaveText('中文输入候选');

    const splitRoot = page.getByTestId('split-host').locator('[data-svadmin-component="SplitGroup"]');
    const firstSep = splitRoot.locator('[role="separator"]').first();
    const sepBox = await firstSep.boundingBox();
    if (!sepBox) throw new Error('Missing SplitGroup separator boundingBox');

    const cx = sepBox.x + sepBox.width / 2;
    const cy = sepBox.y + sepBox.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 120, cy, { steps: 6 });
    await page.mouse.up();

    await expect(splitRoot).toHaveAttribute('data-ratio-sum', '1.0000');
    const ratiosText = await page.getByTestId('split-ratios-readout').textContent();
    const parsed = (ratiosText ?? '').split(',').map(Number);
    expect(parsed.length).toBe(3);
    expect(parsed[0] ?? 0).toBeGreaterThan(0.32);
    expect(parsed.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 4);
  });
});
