import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 90_000 });

async function loginAndOpenEcosystemV5(page: Page): Promise<void> {
  await page.goto('/#/login');
  const identifierInput = page.locator('#login-identifier');
  await identifierInput.waitFor({ state: 'visible', timeout: 15_000 });
  await identifierInput.fill('admin@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });

  await page.goto('/#/workspace/ecosystem');
  const v5Section = page.getByTestId('ecosystem-v5-section');
  await v5Section.waitFor({ state: 'visible', timeout: 20_000 });
  await v5Section.scrollIntoViewIfNeeded();
}

test.describe('/workspace/ecosystem V5 capabilities E2E', () => {
  test('verifies lossless BigDecimal stringMode, ThoughtChain trace replay, Surface-to-Svelte/Registry codegen, partial streaming shimmer, Tree VirtualTable sticky summary, non-modal Tour, and Interest Invokers', async ({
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

    await loginAndOpenEcosystemV5(page);
    const v5 = page.getByTestId('ecosystem-v5-section');

    // 1. P0-A: >64 位无损 BigDecimal NumericInput stringMode 步进绝不丢失第 18 位小数精度
    const decimalReadout = v5.getByTestId('v5-bigdecimal-value');
    await expect(decimalReadout).toHaveText('90071992547409931234.000000000000000005');
    await v5.getByTestId('v5-bigdecimal-control').locator('button[data-numeric-step="up"]').click();
    await expect(decimalReadout).toHaveText('90071992547409931234.000000000000000007');

    // 2. P0-B: ThoughtChain 多步推理与工具执行轨迹渲染及重放更新
    const thoughtChain = v5.getByTestId('thought-chain');
    await expect(thoughtChain).toBeVisible();
    await expect(thoughtChain).toContainText('queryLedgerPartitions');
    await v5.getByTestId('v5-run-thought-chain-btn').click();
    await expect(thoughtChain).toContainText('Run #2: OpenAI SSE Stream');
    await expect(thoughtChain).toContainText('compileSurfaceSfc');

    // 3. P0-C & P2: Surface -> Svelte 5 Runes 源码与 svadmin-block-registry/v1 切换 + 半闭合列流式脉冲骨架
    const codegenOutput = v5.getByTestId('v5-codegen-output');
    await expect(codegenOutput).toContainText('<script lang="ts">');
    await expect(codegenOutput).toContainText('Settlement Audit Cockpit');

    await v5.getByTestId('v5-codegen-tab-manifest').click();
    await expect(codegenOutput).toContainText('"svadmin-block-registry/v1"');
    await expect(codegenOutput).toContainText('"settlement-audit-cockpit"');

    await v5.getByTestId('v5-stream-partial-btn').click();
    await expect(v5.getByTestId('surface-partial-widget-orders_tbl')).toBeVisible();
    await expect(v5.getByTestId('surface-partial-trailing-shimmer')).toBeVisible();

    // 4. P1: VirtualTable 树形分层折叠展开 + 吸底粘性汇总行
    const treeCard = v5.getByTestId('v5-tree-virtual-table');
    await expect(treeCard.getByTestId('virtual-table-summary-row')).toContainText('$1600k');
    // 默认展开 org-platform -> 点击展开二级子节点 team-decimal 显示第三级 pod-precision
    await treeCard.locator('button[data-virtual-tree-toggle="team-decimal"]').click();
    await expect(treeCard).toContainText('Arbitrary-Scale Ledger Pod');

    // 5. P1 & P2: W3C Interest Invoker 键盘 Alt+ArrowUp 无焦点抢夺预览 + 非模态 Tour (mask=false) 透传输入
    const interestBtn = v5.getByTestId('v5-interest-invoker-btn');
    await interestBtn.focus();
    await page.keyboard.press('Alt+ArrowUp');
    await expect(page.getByTestId('v5-interest-popover-card')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('v5-interest-popover-card')).toBeHidden();

    await v5.getByTestId('v5-open-nonmodal-tour-btn').click();
    const tourDialog = page.locator('.svadmin-tour__panel');
    await expect(tourDialog).toBeVisible();
    await expect(tourDialog).toHaveAttribute('aria-modal', 'false');

    // 在非模态引导打开期间直接向底层目标输入框打字，验证无遮罩阻挡且不锁死页面
    const liveInput = v5.getByTestId('v5-nonmodal-live-input');
    await liveInput.fill('Typed smoothly while non-modal Tour is open');
    await expect(liveInput).toHaveValue('Typed smoothly while non-modal Tour is open');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
