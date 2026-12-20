import fs from 'node:fs';
import { expect, test, type Download, type Page } from '@playwright/test';

test.describe.configure({ timeout: 90_000 });

interface CapturedDownloadEvent {
  readonly fileName: string;
  readonly content: string;
  readonly mimeType: string;
}

async function installDownloadObserver(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const store: CapturedDownloadEvent[] = [];
    Reflect.set(window, '__svadminCapturedDownloads', store);
    window.addEventListener('svadmin:surface-file-download', (ev) => {
      const detail = (ev as CustomEvent<CapturedDownloadEvent>).detail;
      if (detail) store.push(detail);
    });
  });
}

async function readCapturedOrDiskDownload(
  page: Page,
  download: Download,
  expectedFileName: string,
): Promise<string> {
  try {
    const diskPath = await download.path();
    if (diskPath) return fs.readFileSync(diskPath, 'utf8');
  } catch {
    // macOS Seatbelt --single-process 下 LSQuarantine XPC 被禁时回退读取浏览器侧捕获的真实下载载荷
  }
  const captured = await page.evaluate((targetName) => {
    const list = (Reflect.get(window, '__svadminCapturedDownloads') ?? []) as CapturedDownloadEvent[];
    return [...list].reverse().find((item) => item.fileName === targetName)?.content ?? null;
  }, expectedFileName);
  expect(captured).not.toBeNull();
  return captured as string;
}

async function loginToExample(page: Page): Promise<void> {
  await page.goto('/#/login');
  const identifierInput = page.locator('#login-identifier');
  await identifierInput.waitFor({ state: 'visible', timeout: 15_000 });
  await identifierInput.fill('admin@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });
}

test.describe('Surface Codegen .dsl/.surface.json Download & CLI Command Copy E2E', () => {
  test('downloads .dsl and .surface.json and copies create-svadmin surface CLI commands in /workspace/ecosystem and /workspace/generative', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await installDownloadObserver(page);

    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      const text = msg.text();
      if (msg.type() === 'error' && !text.includes('504 (Outdated Optimize Dep)')) {
        consoleErrors.push(text);
      }
    });

    await loginToExample(page);

    // ─── 1. 验证 /workspace/ecosystem 代码固化面板下载与 CLI 复制 ───
    await page.goto('/#/workspace/ecosystem');
    const v5 = page.getByTestId('ecosystem-v5-section');
    await v5.waitFor({ state: 'visible', timeout: 20_000 });

    const v5ExportBar = v5.getByTestId('v5-codegen-export-bar');
    await v5ExportBar.scrollIntoViewIfNeeded();
    await expect(v5ExportBar).toBeVisible();

    const [v5DslDownload] = await Promise.all([
      page.waitForEvent('download'),
      v5ExportBar.getByTestId('v5-download-dsl-btn').click(),
    ]);
    expect(v5DslDownload.suggestedFilename()).toBe('settlement-audit-cockpit.dsl');
    const v5DslText = await readCapturedOrDiskDownload(
      page,
      v5DslDownload,
      'settlement-audit-cockpit.dsl',
    );
    expect(v5DslText).toContain('root = Surface("v5-settlement-cockpit"');

    const [v5JsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      v5ExportBar.getByTestId('v5-download-json-btn').click(),
    ]);
    expect(v5JsonDownload.suggestedFilename()).toBe('settlement-audit-cockpit.surface.json');
    const v5JsonText = await readCapturedOrDiskDownload(
      page,
      v5JsonDownload,
      'settlement-audit-cockpit.surface.json',
    );
    expect(v5JsonText).toContain('"surfaceId": "v5-settlement-cockpit"');

    // 下载 .surface.json 后，CLI 预览自动切换至 .surface.json；再切到 --diff 并一键复制
    await v5ExportBar.getByTestId('v5-cli-action-diff').click();
    const v5CliPreview = v5ExportBar.getByTestId('v5-cli-command-preview');
    await expect(v5CliPreview).toContainText(
      'bunx @svadmin/create surface ./settlement-audit-cockpit.surface.json --block-name settlement-audit-cockpit --component-name SettlementAuditCockpit --diff',
    );
    const v5CopyBtn = v5ExportBar.getByTestId('v5-copy-cli-btn');
    await v5CopyBtn.click();
    await expect(v5CopyBtn).toHaveAttribute('data-copied', 'true');

    // ─── 2. 验证 /workspace/generative 代码固化面板下载、CLI 复制与越权 Fail-Closed 锁定 ───
    await page.goto('/#/workspace/generative');
    const wbPanel = page.getByTestId('workbench-codegen-panel');
    await wbPanel.waitFor({ state: 'visible', timeout: 20_000 });

    // 切换到场景 2（瑕疵 JSON 本地确定性修复），立刻生成稳定 SurfaceSpec 与代码固化包
    await page.getByTestId('preset-noisy-repair').click();
    await expect(wbPanel.getByTestId('workbench-codegen-output')).toContainText('<script lang="ts">');

    const wbExportBar = wbPanel.getByTestId('workbench-codegen-export-bar');
    const [wbDslDownload] = await Promise.all([
      page.waitForEvent('download'),
      wbExportBar.getByTestId('workbench-download-dsl-btn').click(),
    ]);
    const wbDslName = wbDslDownload.suggestedFilename();
    expect(wbDslName).toMatch(/\.dsl$/u);
    const wbDslText = await readCapturedOrDiskDownload(page, wbDslDownload, wbDslName);
    expect(wbDslText).toContain('root = Surface(');

    const [wbJsonDownload] = await Promise.all([
      page.waitForEvent('download'),
      wbExportBar.getByTestId('workbench-download-json-btn').click(),
    ]);
    const wbJsonName = wbJsonDownload.suggestedFilename();
    expect(wbJsonName).toMatch(/\.surface\.json$/u);
    const wbJsonText = await readCapturedOrDiskDownload(page, wbJsonDownload, wbJsonName);
    expect(wbJsonText).toContain('"schemaVersion": "surface/v1"');

    await wbExportBar.getByTestId('workbench-cli-action-manifest').click();
    await expect(wbExportBar.getByTestId('workbench-cli-command-preview')).toContainText('--export-manifest');
    const wbCopyBtn = wbExportBar.getByTestId('workbench-copy-cli-btn');
    await wbCopyBtn.click();
    await expect(wbCopyBtn).toHaveAttribute('data-copied', 'true');

    // 切换到场景 3（越权字段拦截），验证 Fail-Closed 自动锁定导出按钮与代码固化区
    await page.getByTestId('preset-unauthorized-probe').click();
    await expect(wbPanel.getByTestId('workbench-codegen-locked')).toBeVisible();
    await expect(wbExportBar.getByTestId('workbench-download-dsl-btn')).toBeDisabled();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
