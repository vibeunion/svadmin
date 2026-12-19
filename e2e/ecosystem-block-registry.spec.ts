import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 90_000 });

async function loginAndOpenEcosystemLab(page: Page): Promise<void> {
  await page.goto('/#/login');
  const identifierInput = page.locator('#login-identifier');
  await identifierInput.waitFor({ state: 'visible', timeout: 15_000 });
  await identifierInput.fill('admin@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });

  const registryResponsePromise = page.waitForResponse(
    (res) => res.url().includes('/registry/blocks.v1.json') && res.status() === 200,
    { timeout: 20_000 },
  );

  await page.goto('/#/workspace/ecosystem');
  const registryResponse = await registryResponsePromise;
  const manifestJson: unknown = await registryResponse.json();
  expect(typeof manifestJson).toBe('object');
  expect(manifestJson).not.toBeNull();
  expect(Reflect.get(manifestJson as object, '$schemaVersion')).toBe('svadmin-block-registry/v1');
  expect(Reflect.get(manifestJson as object, '$schema')).toBe('./block-registry.schema.json');
}

test.describe('/workspace/ecosystem static Block Registry JSON Schema & live --diff preview', () => {
  test('serves static /registry/blocks.v1.json & schema, filters materials, inspects SHA-256 files, and drives 5-state live --diff edits', async ({
    page,
    request,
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

    // 1. 静态 JSON Schema 契约端点可直接拉取并携带规范 URN $id
    const schemaRes = await request.get('/registry/block-registry.schema.json');
    expect(schemaRes.status()).toBe(200);
    const schemaBody: unknown = await schemaRes.json();
    expect(typeof schemaBody).toBe('object');
    expect(schemaBody).not.toBeNull();
    expect(Reflect.get(schemaBody as object, '$id')).toBe('urn:svadmin:schema:block-registry:v1');

    // 2. 登录并进入 /workspace/ecosystem，验证画廊异步加载 22 个官方区块清单
    await loginAndOpenEcosystemLab(page);

    const showcasePage = page.locator('[data-app-page="ecosystem-showcase"]');
    await expect(showcasePage).toBeVisible({ timeout: 20_000 });

    const gallery = showcasePage.getByTestId('block-gallery-showcase');
    await gallery.scrollIntoViewIfNeeded();
    await expect(gallery).toBeVisible({ timeout: 15_000 });

    const schemaBadge = gallery.getByTestId('block-gallery-schema-badge');
    await expect(schemaBadge).toContainText('svadmin-block-registry/v1 · svadmin-official-blocks (22)', {
      timeout: 15_000,
    });

    // 3. 动态分类过滤（workflow）+ 搜索框定位 step-form + 响应式视口切换 + 源码与 SHA-256 校验
    const workflowCatBtn = gallery.locator('button[data-block-cat="workflow"]');
    await expect(workflowCatBtn).toBeVisible();
    await workflowCatBtn.click();
    const workflowCard = gallery.locator('[data-block-card="workflow"]');
    await expect(workflowCard).toBeVisible();
    await expect(workflowCard).toContainText(
      'bunx @svadmin/create add block workflow --block-registry /registry/blocks.v1.json',
    );

    await gallery.locator('button[data-block-cat="all"]').click();
    const searchInput = gallery.getByTestId('block-gallery-search');
    await searchInput.fill('step-form');
    const stepFormCard = gallery.locator('[data-block-card="step-form"]');
    await expect(stepFormCard).toBeVisible();
    await stepFormCard.locator('.svadmin-block-gallery__pick').click();

    await gallery.locator('button[data-viewport-btn="mobile"]').click();
    await expect(gallery.getByTestId('block-gallery-viewport')).toHaveAttribute('data-viewport', 'mobile');

    await gallery.locator('button[data-stage-tab="files"]').click();
    await expect(gallery.getByTestId('block-gallery-files-view')).toBeVisible();
    const fileSha = (await gallery.getByTestId('block-gallery-file-sha').textContent())?.trim() ?? '';
    expect(fileSha).toMatch(/^[0-9a-f]{64}$/);
    await expect(gallery.getByTestId('block-gallery-file-source')).toContainText('<script');

    // 4. 切换到实时 --diff 补丁舞台，完整遍历五种状态并实时编辑本地缓冲区触发 LCS 重算
    await stepFormCard.locator('button[data-diff-jump="step-form"]').click();
    const diffPanel = gallery.getByTestId('block-gallery-diff-panel');
    await expect(diffPanel).toBeVisible();
    await expect(diffPanel).toContainText(
      'bunx @svadmin/create add block step-form --block-registry /registry/blocks.v1.json --diff',
    );

    const diffStatus = diffPanel.getByTestId('block-diff-status');
    // 默认预设 locally-modified
    await expect(diffStatus).toHaveAttribute('data-diff-status', 'locally-modified');
    await expect(diffPanel.getByTestId('block-diff-unified')).toContainText('--- a/');

    // 切换到 clean-installed -> unchanged（零差异块）
    await diffPanel.locator('button[data-diff-preset="clean-installed"]').click();
    await expect(diffStatus).toHaveAttribute('data-diff-status', 'unchanged');
    await expect(diffPanel.getByTestId('block-diff-clean')).toBeVisible();
    await expect(diffPanel.getByTestId('block-diff-totals')).toContainText('+0');
    await expect(diffPanel.getByTestId('block-diff-totals')).toContainText('-0');

    // 在 clean-installed 基础上实时编辑本地缓冲区 -> 立即转为 locally-modified 并输出 Unified Diff
    const localEditor = diffPanel.getByTestId('block-diff-local-editor');
    const cleanSource = await localEditor.inputValue();
    await localEditor.fill(`${cleanSource}\n<!-- Playwright live local edit -->\n`);
    await expect(diffStatus).toHaveAttribute('data-diff-status', 'locally-modified');
    await expect(diffPanel.getByTestId('block-diff-unified')).toContainText('-<!-- Playwright live local edit -->');

    // 切换到 registry-updated -> 在旧版快照基础上追加本地改动 -> 立即转为双端分叉 diverged
    await diffPanel.locator('button[data-diff-preset="registry-updated"]').click();
    await expect(diffStatus).toHaveAttribute('data-diff-status', 'registry-updated');
    const olderInstalledSource = await localEditor.inputValue();
    await localEditor.fill(`${olderInstalledSource}\n<!-- Diverged local team hotfix -->\n`);
    await expect(diffStatus).toHaveAttribute('data-diff-status', 'diverged');
    await expect(diffPanel.getByTestId('block-diff-unified')).toContainText('-<!-- Diverged local team hotfix -->');

    // 切换到 not-installed -> added
    await diffPanel.locator('button[data-diff-preset="not-installed"]').click();
    await expect(diffStatus).toHaveAttribute('data-diff-status', 'added');
    await expect(localEditor).toBeDisabled();

    // 5. 在线 JSON 清单注入抽屉的 Schema 错误拦截与远程清单重载恢复
    await gallery.getByTestId('block-gallery-json-toggle').click();
    const jsonDrawer = gallery.getByTestId('block-gallery-json-drawer');
    await expect(jsonDrawer).toBeVisible();
    await jsonDrawer.getByTestId('block-gallery-json-input').fill(
      JSON.stringify({ $schemaVersion: 'invalid/v0', name: 'broken', blocks: [] }),
    );
    await jsonDrawer.getByTestId('block-gallery-json-apply').click();
    await expect(jsonDrawer.getByTestId('block-gallery-json-error')).toContainText(
      'Unsupported block registry schema',
    );

    // 关闭抽屉并点击重载按钮重新拉取 /registry/blocks.v1.json
    await gallery.getByTestId('block-gallery-json-toggle').click();
    await expect(jsonDrawer).toBeHidden();
    const reloadPromise = page.waitForResponse(
      (res) => res.url().includes('/registry/blocks.v1.json') && res.status() === 200,
    );
    await gallery.getByTestId('block-gallery-reload-btn').click();
    await reloadPromise;
    await expect(schemaBadge).toContainText('svadmin-official-blocks (22)');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
