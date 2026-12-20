import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 90_000 });

async function loginAndOpenEcosystemV6(page: Page): Promise<void> {
  await page.goto('/#/login');
  const identifierInput = page.locator('#login-identifier');
  await identifierInput.waitFor({ state: 'visible', timeout: 15_000 });
  await identifierInput.fill('admin@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });

  await page.goto('/#/workspace/ecosystem');
  const v6Section = page.getByTestId('ecosystem-v6-section');
  await v6Section.waitFor({ state: 'visible', timeout: 25_000 });
  await v6Section.scrollIntoViewIfNeeded();
}

test.describe('/workspace/ecosystem V6 capabilities E2E', () => {
  test('verifies OKLCH ThemeStudio WCAG AA auto-healing, @widget surgical patch & checkpoint rollback, lossless Svelte 5 codegen, Excel auto-append TSV paste, Invoker Dirty Diff modal, and cross-container invalid field focus', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });

    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      const text = msg.text();
      if (msg.type() === 'error' && !text.includes('504 (Outdated Optimize Dep)')) {
        consoleErrors.push(text);
      }
    });

    await loginAndOpenEcosystemV6(page);
    const v6 = page.getByTestId('ecosystem-v6-section');

    // 1. OKLCH ThemeStudio: 切换极亮琥珀色预设验证 WCAG AA 自动自愈与 DTCG .tokens.json 导出切换
    await v6.getByTestId('theme-preset-amber-alert').click();
    await expect(v6.getByTestId('theme-studio-wcag-summary')).toContainText('4.5:1');
    await v6.getByTestId('theme-export-tab-dtcg').click();
    await expect(v6.getByTestId('theme-studio-export-code')).toContainText('"$type": "color"');
    await expect(v6.getByTestId('theme-studio-export-code')).toContainText('#FFD60A');

    // 2. Point-and-Ask @widget 节点拾取 + 手术刀式局部升级为双轴图 + 无损 Codegen 字段检验 + cp-0 检查点回退
    await v6.getByTestId('surface-inspect-btn-kpi_orders').click();
    await expect(v6.getByTestId('v6-surgical-prompt-readout')).toContainText('@widget:kpi_orders');

    await expect(v6.getByTestId('v6-lossless-codegen-pre')).toContainText('stageField="stage"');
    await v6.getByTestId('v6-apply-surgical-patch-btn').click();
    await expect(v6.getByTestId('v6-checkpoint-badge')).toContainText('cp-1');
    await expect(v6.getByTestId('v6-lossless-codegen-pre')).toContainText(
      'type="dual-axes"',
    );
    await expect(v6.getByTestId('v6-lossless-codegen-pre')).toContainText(
      'barField="amount" lineField="marginPct"',
    );

    await v6.getByTestId('v6-rollback-cp0-btn').click();
    await expect(v6.getByTestId('v6-checkpoint-badge')).toContainText('cp-0');
    await expect(v6.getByTestId('v6-lossless-codegen-pre')).toContainText('type="funnel"');

    // 3. Excel 多行引号 TSV 模拟粘贴自动尾部补行
    await v6.getByTestId('v6-simulate-excel-paste-btn').click();
    await expect(v6.getByTestId('v6-excel-preview-table')).toContainText('SKU-903');
    await expect(v6.getByTestId('v6-excel-paste-summary')).toContainText('2');

    // 4. W3C Invoker Commands (commandfor="v6-dirty-diff-modal" command="show-modal") 声明式唤起脏字段对比弹窗并单字段还原
    await v6.getByTestId('v6-invoker-open-diff-btn').click();
    const diffBody = page.getByTestId('form-dirty-diff-modal-body');
    await expect(diffBody).toBeVisible();
    await expect(diffBody).toContainText('edge-gateway-sg2-ha');
    await page.getByTestId('dirty-diff-revert-gatewayName').click();
    await expect(page.getByTestId('dirty-diff-row-gatewayName')).toHaveCount(0);
    await page.keyboard.press('Escape');

    // 5. 跨未激活 Tab + 默认收起的 <details> 自动穿透展开并聚焦非法输入控件
    await v6.getByTestId('v6-trigger-invalid-focus-btn').click();
    await expect(v6.getByTestId('v6-revealed-containers-msg')).toBeVisible();
    await expect(v6.getByTestId('v6-hidden-invalid-input')).toBeFocused();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
