import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ timeout: 90_000 });

async function loginToAdminShell(page: Page): Promise<void> {
  await page.goto('/#/login');
  const identifierInput = page.locator('#login-identifier');
  await identifierInput.waitFor({ state: 'visible', timeout: 15_000 });
  await identifierInput.fill('admin@example.com');
  await page.locator('#login-password').fill('demo');
  await page.locator('form button[type="submit"]').click();
  await expect(page).toHaveURL(/#\/(?:\?[^#]*)?$/, { timeout: 15_000 });
  await page.goto('/#/workspace/ecosystem');
  await page.getByTestId('ecosystem-v5-section').waitFor({ state: 'visible', timeout: 20_000 });
}

test.describe('Global Copilot OpenAI SSE & ThoughtChain E2E', () => {
  test('streams OpenAI SSE reasoning & tool_calls, executes read-only MCP inventory tool, renders live ThoughtChain timeline, and reports token/TTFT telemetry', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 960 });

    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      const text = msg.text();
      if (msg.type() === 'error' && !text.includes('504 (Outdated Optimize Dep)')) {
        consoleErrors.push(text);
      }
    });

    await loginToAdminShell(page);

    const openBtn = page.getByRole('button', { name: 'Open AI assistant' });
    await openBtn.waitFor({ state: 'visible', timeout: 15_000 });
    await openBtn.click();

    const dialog = page.locator('section[aria-label="AI assistant"]');
    await expect(dialog).toBeVisible();

    const composerInput = dialog.getByRole('textbox', { name: 'Message AI assistant' });
    await composerInput.fill('/low');
    const slashOption = dialog.getByRole('option', { name: /Low-Stock Triage/i });
    await expect(slashOption).toBeVisible();
    await slashOption.click();
    await expect(composerInput).toHaveValue('Which products are below minimum stock?');

    await composerInput.press('Enter');

    const dialogThoughtChain = dialog.getByTestId('chat-dialog-thought-chain');
    await expect(dialogThoughtChain).toBeVisible({ timeout: 15_000 });
    await expect(dialogThoughtChain).toContainText('Reasoning & Planning');
    await expect(dialogThoughtChain).toContainText('Tool · mcp_inventory_query');
    await expect(dialogThoughtChain).toContainText('Synthesize Operations Brief');

    await expect(dialog).toContainText('Read-only MCP inventory check complete.', { timeout: 15_000 });
    await expect(dialog).toContainText('Low-stock products:');

    const telemetryBar = dialog.getByTestId('chat-usage-telemetry');
    await expect(telemetryBar).toBeVisible();
    await expect(telemetryBar).toContainText('gpt-4.1-mini-sse');
    await expect(telemetryBar).toContainText('tokens');
    await expect(telemetryBar).toContainText('TTFT');

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
