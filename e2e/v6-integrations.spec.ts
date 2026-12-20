import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 120_000 });

async function loginDemoAdmin(page: Page): Promise<void> {
  await page.goto('/#/login');
  const identifierInput = page.locator('#login-identifier');
  await identifierInput.waitFor({ state: 'visible', timeout: 15_000 });
  await identifierInput.fill('admin@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });
}

test.describe('V6 end-to-end deep integrations (ThemeSettingsDrawer OKLCH, Generative @widget ChatDialog, ModalForm confirmDirtyDiff)', () => {
  test('1. Global topbar ThemeSettingsDrawer applies OKLCH Amber Alert WCAG AA auto-healing, compact density geometry tokens, and persists across reload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await loginDemoAdmin(page);

    const appearanceBtn = page.locator('header button[aria-label*="Appearance"], header button[aria-label*="外观"]').first();
    await appearanceBtn.click();

    const oklchStrip = page.getByTestId('oklch-live-strip');
    await expect(oklchStrip).toBeVisible();

    await oklchStrip.getByTestId('oklch-seed-amber').click();
    await expect(oklchStrip.getByTestId('oklch-wcag-badge')).toContainText('WCAG AA');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'custom');

    const densitySelect = page.locator('select[data-theme-density-preset]');
    await densitySelect.selectOption('compact');
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.style.getPropertyValue('--svadmin-control-height')),
      )
      .toBe('31px');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'custom');
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.style.getPropertyValue('--svadmin-control-height')),
      )
      .toBe('31px');
  });

  test('2. /workspace/generative picks @widget:<id> on SurfaceRenderer, prefills ChatDialog composer, streams surgical LineChart patch & inline Mini-Surface, and rolls back to cp-0', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await loginDemoAdmin(page);

    await page.goto('/#/workspace/generative');
    const surgicalPanel = page.getByTestId('workbench-surgical-panel');
    await surgicalPanel.waitFor({ state: 'visible', timeout: 30_000 });

    const chartInspectBtn = page.getByTestId('surface-inspect-btn-chart-stock');
    await chartInspectBtn.waitFor({ state: 'visible', timeout: 15_000 });

    await chartInspectBtn.click();

    const chatSection = surgicalPanel.locator('section[aria-label="AI assistant"]');
    await expect(chatSection).toBeVisible();
    const composerTextarea = chatSection.locator('textarea').first();
    await expect(composerTextarea).toHaveValue(/@widget:chart-stock/);

    await composerTextarea.press('Enter');

    await expect(surgicalPanel.getByTestId('workbench-checkpoint-badge')).toContainText('cp-1', {
      timeout: 15_000,
    });
    await expect(page.getByTestId('workbench-codegen-output')).toContainText('type="line"');

    await expect(chatSection.getByTestId('chat-inline-surface-merge-btn')).toBeVisible({
      timeout: 10_000,
    });

    await chatSection.locator('button[aria-label="Close AI assistant"]').click();
    await surgicalPanel.getByTestId('workbench-surgical-rollback-btn').click();
    await expect(surgicalPanel.getByTestId('workbench-checkpoint-badge')).toContainText('cp-0');
    await expect(page.getByTestId('workbench-codegen-output')).toContainText('type="bar"');
  });

  test('3. /workspace/ecosystem ModalForm with built-in confirmDirtyDiff intercepts submit, reverts single field, and commits confirmed payload', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await loginDemoAdmin(page);

    await page.goto('/#/workspace/ecosystem');
    const v6 = page.getByTestId('ecosystem-v6-section');
    await v6.waitFor({ state: 'visible', timeout: 30_000 });
    await v6.scrollIntoViewIfNeeded();

    await v6.getByTestId('v6-open-modalform-diff-btn').click();
    const dialog = page.locator('[role="dialog"]').first();
    await expect(dialog).toBeVisible();

    const clusterInput = dialog.locator('input[name="routeCluster"]');
    const ownerInput = dialog.locator('input[name="ownerTeam"]');
    await clusterInput.fill('sg-core-02-ha');
    await ownerInput.fill('edge-ops-team');

    await dialog.locator('button[type="submit"]').click();
    const diffBody = page.getByTestId('form-dirty-diff-modal-body');
    await expect(diffBody).toBeVisible();
    await expect(diffBody).toContainText('sg-core-02-ha');
    await expect(diffBody).toContainText('edge-ops-team');

    await page.getByTestId('dirty-diff-revert-ownerTeam').click();
    await expect(page.getByTestId('dirty-diff-row-ownerTeam')).toHaveCount(0);

    await page
      .locator('[role="dialog"]')
      .filter({ has: diffBody })
      .locator('button')
      .filter({ hasText: /Confirm & Submit|确认并提交/ })
      .click();

    const submittedReadout = v6.getByTestId('v6-modalform-submitted-readout');
    await expect(submittedReadout).toContainText('"routeCluster":"sg-core-02-ha"');
    await expect(submittedReadout).toContainText('"ownerTeam":"platform-sre"');
  });
});
