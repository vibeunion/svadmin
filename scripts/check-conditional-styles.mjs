import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from '@playwright/test';

function compileConditionalCss() {
  const root = process.cwd();
  const cacheDir = resolve(root, 'node_modules/.cache');
  mkdirSync(cacheDir, { recursive: true });
  const workDir = mkdtempSync(join(cacheDir, 'tw4-conditional-'));
  try {
    const inputPath = join(workDir, 'host.css');
    const outputPath = join(workDir, 'out.css');
    writeFileSync(
      inputPath,
      `@import "tailwindcss";
@import ${JSON.stringify(resolve(root, 'packages/ui/dist/tailwind.css'))};
@source inline("bg-primary text-primary-foreground bg-muted text-muted-foreground grid-cols-2 px-5 justify-center px-2 px-[10px]");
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

const css = compileConditionalCss();
const checks = [];
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  for (const width of [390, 767, 768, 1440, 1920]) {
    for (const dark of [false, true]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      try {
        await page.setContent(`<!doctype html><html class="${dark ? 'dark' : ''}"><body>
          <div id="sidebar" class="svadmin-sidebar-expanded"></div>
          <div id="content" class="sidebar-content-expanded svadmin-sidebar-content-expanded"></div>
          <div id="step" class="bg-primary text-primary-foreground"></div>
          <div id="social" style="display:grid;width:200px" class="grid-cols-2"><span>A</span><span>B</span></div>
          <div id="tools" style="display:inline-block" class="w-[560px]">Tools</div>
          <div id="spacing" style="display:flex" class="px-5 justify-center"></div>
        </body></html>`);
        await page.addStyleTag({ content: css });
        const value = (id, property) => page.locator(`#${id}`).evaluate((element, property) => getComputedStyle(element)[property], property);
        async function assertStepColor(background, foreground) {
          const colors = await page.locator('#step').evaluate((element, tokens) => {
            const probe = document.createElement('span');
            probe.style.backgroundColor = `var(--${tokens[0]})`;
            probe.style.color = `var(--${tokens[1]})`;
            element.append(probe);
            const expected = [getComputedStyle(probe).backgroundColor, getComputedStyle(probe).color];
            const actual = [getComputedStyle(element).backgroundColor, getComputedStyle(element).color];
            probe.remove();
            return { expected, actual };
          }, [background, foreground]);
          assert.deepEqual(colors.actual, colors.expected);
        }
        assert.equal(await value('sidebar', 'width'), '252px');
        assert.equal(await value('content', 'marginLeft'), width >= 768 ? '252px' : '0px');
        await page.locator('#sidebar').evaluate((element) => { element.className = 'svadmin-sidebar-collapsed'; });
        await page.locator('#content').evaluate((element) => { element.className = 'sidebar-content-collapsed svadmin-sidebar-content-collapsed'; });
        assert.equal(await value('sidebar', 'width'), '70px');
        assert.equal(await value('content', 'marginLeft'), width >= 768 ? '70px' : '0px');
        assert.equal(await value('social', 'gridTemplateColumns'), '100px 100px');
        assert.equal(await value('tools', 'width'), '560px');
        await page.locator('#tools').evaluate((element) => { element.className = 'w-auto min-w-[200px]'; });
        assert.equal(await value('tools', 'minWidth'), '200px');
        assert.equal(await value('spacing', 'paddingLeft'), '20px');
        assert.equal(await value('spacing', 'justifyContent'), 'center');
        for (const [name, padding] of [['px-2', '8px'], ['px-[10px]', '10px']]) {
          await page.locator('#spacing').evaluate((element, name) => { element.className = name; }, name);
          assert.equal(await value('spacing', 'paddingLeft'), padding);
        }
        await assertStepColor('primary', 'primary-foreground');
        await page.locator('#step').evaluate((element) => { element.className = 'bg-muted text-muted-foreground'; });
        await assertStepColor('muted', 'muted-foreground');
        if (width >= 768) {
          await page.locator('html').evaluate((element) => { element.dir = 'rtl'; });
          assert.equal(await value('content', 'marginLeft'), '0px');
          assert.equal(await value('content', 'marginRight'), '70px');
        }
        // Verify standalone semantic sidebar classes independently of legacy aliases.
        await page.locator('html').evaluate((element) => { element.dir = 'ltr'; });
        for (const [state, size] of [['expanded', '252px'], ['collapsed', '70px']]) {
          await page.locator('#sidebar').evaluate((element, state) => { element.className = `svadmin-sidebar-${state}`; }, state);
          await page.locator('#content').evaluate((element, state) => { element.className = `svadmin-sidebar-content-${state}`; }, state);
          assert.equal(await value('sidebar', 'width'), size);
          assert.equal(await value('content', 'marginLeft'), width >= 768 ? size : '0px');
          await page.locator('html').evaluate((element) => { element.dir = 'rtl'; });
          assert.equal(await value('content', 'marginLeft'), '0px');
          assert.equal(await value('content', 'marginRight'), width >= 768 ? size : '0px');
          await page.locator('html').evaluate((element) => { element.dir = 'ltr'; });
        }
        await page.locator('#tools').evaluate((element) => { element.className = 'w-auto min-w-[200px]'; });
        assert.equal(await value('tools', 'minWidth'), '200px');
        checks.push({ width, dark, expanded: true, collapsed: true, responsive: true, controls: true, semanticStates: true });
      } finally { await page.close(); }
    }
  }
  assert.equal(checks.length, 10);
  mkdirSync('test-results/ui-styles', { recursive: true });
  writeFileSync('test-results/ui-styles/conditional-styles.json', `${JSON.stringify({
    testedCommit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    cssSha256: createHash('sha256').update(css).digest('hex'),
    scope: 'Computed native CSS for class names statically checked against real Svelte directives under Tailwind v4 single-entry compilation; not full component behavior',
    checks,
  }, null, 2)}\n`);
  console.info(`Conditional native styles: ${checks.length} responsive/theme cases passed`);
} finally { await browser.close(); }
