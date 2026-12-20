import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { chromium, expect } from '@playwright/test';
import { surfaceTableRecipe } from '../packages/ui/dist/recipes.js';
import { stableScreenshot } from './stable-screenshot.mjs';
import { verifyPrimitiveFallbacks } from './ui-fallback-evidence.mjs';

const root = process.cwd();
const output = resolve(root, 'test-results/ui-styles');
mkdirSync(output, { recursive: true });
// Never upload screenshots left over from a different commit after a failed case.
for (const file of readdirSync(output)) {
  if (/^\d+x\d+-(light|dark)(-(baseline|reference|published))?\.(png|json)$/.test(file)
    || /^fallback-.*\.png$/.test(file)
    || ['provenance.json', 'results.json', 'conditional-styles.json', 'fallback-contrast.json'].includes(file)) {
    rmSync(resolve(output, file));
  }
}

function compilePublishedHostCss() {
  const cacheDir = resolve(root, 'node_modules/.cache');
  mkdirSync(cacheDir, { recursive: true });
  const workDir = mkdtempSync(join(cacheDir, 'tw4-ui-browser-'));
  try {
    const inputPath = join(workDir, 'host.css');
    const outputPath = join(workDir, 'out.css');
    writeFileSync(
      inputPath,
      `@import "tailwindcss";
@import ${JSON.stringify(resolve(root, 'packages/ui/dist/tailwind.css'))};
@source ${JSON.stringify(resolve(root, 'packages/surface/src'))};
@source ${JSON.stringify(resolve(root, 'packages/surface/fixtures/native-styles'))};
`,
      'utf8',
    );
    execFileSync(resolve(root, 'node_modules/.bin/tailwindcss'), ['-i', inputPath, '-o', outputPath], {
      cwd: root,
      stdio: 'pipe',
    });
    return readFileSync(outputPath, 'utf8');
  } finally {
    rmSync(workDir, { force: true, recursive: true });
  }
}

const publishedCss = compilePublishedHostCss();
const server = await createServer({
  configFile: false,
  root: resolve(root, 'packages/surface/fixtures/native-styles'),
  plugins: [svelte(), {
    name: 'native-css-evidence',
    configureServer(vite) {
      vite.middlewares.use((request, response, next) => {
        if (!request.url?.startsWith('/__ui.css')) return next();
        response.setHeader('Content-Type', 'text/css');
        response.setHeader('Cache-Control', 'no-store');
        response.end(publishedCss);
      });
    },
  }],
  resolve: { dedupe: ['svelte'] },
  optimizeDeps: { exclude: ['@svadmin/ui', '@svadmin/core', '@svadmin/surface'] },
  server: { host: '127.0.0.1', port: 4177, strictPort: true, fs: { allow: [root] } },
});
const checks = [];
const pageErrors = [];
const failures = [];
// Precision-oriented, single-threaded CPU rasterization for this screenshot fixture only.
const screenshotLaunchArgs = [
  '--disable-skia-runtime-opts',
  '--disable-gpu',
  '--disable-partial-raster',
  '--num-raster-threads=1',
];
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    args: screenshotLaunchArgs,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  });
  async function open(viewport, query) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
    page.setDefaultTimeout(15_000);
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.goto(`http://127.0.0.1:4177/?${query}`, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: 'Tokens, recipes and existing UI' }).waitFor();
    await page.mouse.move(0, 0);
    await page.evaluate(async () => {
      history.scrollRestoration = 'manual';
      await document.fonts.ready;
      window.scrollTo(0, 0);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    return page;
  }
  async function capturePublishedStyles(page, name) {
    const styles = await page.evaluate(() => [...document.querySelectorAll('body *')].map((el) => {
      const css = getComputedStyle(el);
      const bounds = el.getBoundingClientRect();
      return { tag: el.tagName, class: el.getAttribute('class'), bounds: [bounds.x, bounds.y, bounds.width, bounds.height],
        color: css.color, background: css.backgroundColor, border: css.border, padding: css.padding,
        shadow: css.boxShadow, opacity: css.opacity, font: css.font, display: css.display };
    }));
    writeFileSync(resolve(output, `${name}-published.json`), `${JSON.stringify(styles, null, 2)}\n`);
  }
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
    for (const dark of [0, 1]) {
      const name = `${viewport.width}x${viewport.height}-${dark ? 'dark' : 'light'}`;
      let page;
      try {
        page = await open(viewport, `variants=1&dark=${dark}`);
        assert.equal(await page.getByRole('button', { name: 'Disabled action' }).isDisabled(), true);
        assert.equal(await page.locator('article[aria-busy="true"]').count(), 1);
        assert.equal(await page.getByRole('alert').count(), 2);
        const metricPadding = await page.locator('[data-surface-tone="success"] .svadmin-stats-card').first().evaluate((el) => getComputedStyle(el).paddingTop);
        assert.equal(metricPadding, '20px');
        const neutralPadding = await page.locator('[data-surface-tone="neutral"] .svadmin-stats-card').first().evaluate((el) => getComputedStyle(el).paddingTop);
        assert.equal(neutralPadding, '20px');
        const tableCell = page.locator('.svadmin-surface-table__cell[data-slot="table-cell"]').first();
        assert.equal(await tableCell.evaluate((el) => getComputedStyle(el).paddingTop), '8px');
        assert.equal(await tableCell.evaluate((el) => getComputedStyle(el).fontSize), '14px');
        const metricState = page.locator('#state-error-label').locator('..').locator('[role="alert"]');
        const stateStyle = await metricState.evaluate((el) => {
          const style = getComputedStyle(el);
          const probe = document.createElement('span');
          probe.style.color = 'var(--info)';
          el.append(probe);
          const expected = getComputedStyle(probe).color;
          probe.remove();
          return { width: style.borderInlineStartWidth, color: style.borderInlineStartColor, expected, padding: style.paddingTop, height: style.minHeight };
        });
        assert.equal(stateStyle.width, '3px');
        assert.equal(stateStyle.color, stateStyle.expected);
        assert.equal(stateStyle.padding, '20px');
        assert.equal(stateStyle.height, '96px');
        const nested = page.getByRole('region', { name: 'Nested theme' }).locator('.svadmin-stats-card');
        const nestedStyle = await nested.evaluate((el) => {
          const probe = document.createElement('span');
          probe.style.color = 'var(--success)';
          el.append(probe);
          const expected = getComputedStyle(probe).color;
          probe.remove();
          return { actual: getComputedStyle(el).borderInlineStartColor, expected };
        });
        assert.equal(nestedStyle.actual, nestedStyle.expected);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `${name}: horizontal overflow`);
        const image = await stableScreenshot(() => page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' }));
        writeFileSync(resolve(output, `${name}.png`), image);
        await capturePublishedStyles(page, name);
        const tableState = page.locator('.table-state').first();
        const originalStateClass = await tableState.getAttribute('class');
        assert.equal(await tableState.evaluate(el => getComputedStyle(el).minHeight), '128px');
        await tableState.evaluate((el, classes) => el.classList.add(...classes.split(/\s+/u)),
          surfaceTableRecipe({ density: 'compact' }).state);
        // Wait for layout flush on computed min-height without relaxing the size contract.
        await expect(tableState).toHaveCSS('min-height', '96px');
        await tableState.evaluate(el => el.style.setProperty('--svadmin-table-state-min-h-compact', '112px'));
        await expect(tableState).toHaveCSS('min-height', '112px');
        await tableState.evaluate((el, originalClass) => {
          el.setAttribute('class', originalClass ?? '');
          el.style.removeProperty('--svadmin-table-state-min-h-compact');
        }, originalStateClass);
        await expect(tableState).toHaveCSS('min-height', '128px');
        await page.getByText('Advanced details', { exact: true }).click();
        assert.equal(await page.locator('details').evaluate((el) => el.open), true);
        await page.getByText('Advanced details', { exact: true }).click();
        assert.equal(await page.locator('details').evaluate((el) => el.open), false);
        await page.getByRole('button', { name: 'Primary action' }).focus();
        assert.equal(await page.getByRole('button', { name: 'Primary action' }).evaluate((el) => el === document.activeElement), true);
        await page.getByLabel('Attachment', { exact: true }).setInputFiles({ name: 'invoice.csv', mimeType: 'text/csv', buffer: Buffer.from('id,total\n1,42\n') });
        assert.ok((await page.locator('.svadmin-file-input__name').textContent())?.includes('invoice.csv'));
        checks.push({ viewport, mode: dark ? 'dark' : 'light', singleEntryTailwindCompiled: true, semanticVariants: true, states: true, compactTokenOverride: true, nestedTheme: true, noHorizontalOverflow: true, controls: true });
      } catch (error) {
        failures.push({ name, error: String(error) });
        console.error(`${name}: ${error}`);
      } finally { await page?.close(); }
    }
  }
  try {
    await verifyPrimitiveFallbacks(browser, { 'tailwind.css': publishedCss }, output);
  } catch (error) {
    failures.push({ name: 'primitive-fallbacks', error: String(error) });
    console.error(`primitive-fallbacks: ${error}`);
  }
  const result = {
    testedCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    publishedEntry: 'packages/ui/dist/tailwind.css',
    publishedCssSha256: createHash('sha256').update(publishedCss).digest('hex'),
    browser: browser.version(),
    screenshotLaunchArgs,
    scope: 'Current real Svelte widget/control fixture under compiled @svadmin/ui/tailwind.css single-entry stylesheet; Chromium only; verifies semantic variants, states, compact overrides, nested theme, overflow, keyboard focus, file input, and color-mix fallbacks.',
    checks, failures, pageErrors,
  };
  writeFileSync(resolve(output, 'results.json'), `${JSON.stringify(result, null, 2)}\n`);
  assert.deepEqual(pageErrors, []);
  assert.deepEqual(failures, []);
  assert.equal(checks.length, 6);
  writeFileSync(resolve(output, 'provenance.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.info(`UI browser compatibility: ${checks.length} viewport/theme cases passed`);
} finally {
  await browser?.close();
  await server.close();
}
