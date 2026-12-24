import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { flushSync, mount, unmount, type Component, type ComponentProps } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import Marquee from './Marquee.svelte';
import Menu from './Menu.svelte';
import MenuItem from './MenuItem.svelte';
import RangeSlider from './RangeSlider.svelte';
import Slider from './Slider.svelte';
import Steps from './Steps.svelte';
import SubMenu from './SubMenu.svelte';
import TopProgressBar from './TopProgressBar.svelte';
import { Progress } from './ui/progress/index.js';

const REPO_ROOT = resolve(import.meta.dirname, '../../../..');

const HORIZON31_UI_ZERO_STYLE_COMPONENTS = [
  'Steps.svelte',
  'ui/progress/progress.svelte',
  'RangeSlider.svelte',
  'Slider.svelte',
  'Menu.svelte',
  'MenuItem.svelte',
  'SubMenu.svelte',
  'Marquee.svelte',
  'TopProgressBar.svelte',
  'LayoutKeepAliveViewport.svelte',
] as const;

const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

const HARDCODED_COLOR_RE = /#[0-9a-fA-F]{6}\b|\brgba?\s*\(/u;

function collectSvelteFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSvelteFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.svelte')) {
      results.push(full);
    }
  }
  return results;
}

describe('Horizon-31 pure-Tailwind v4 closure across @svadmin/ui, create-svadmin, surface/evidence & streamdown', () => {
  const mounted: Array<{ instance: Record<string, unknown>; host: HTMLElement }> = [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- helper accepts arbitrary Svelte component props
  function render<C extends Component<any, any, any>>(
    Component: C,
    props: ComponentProps<C>,
  ): HTMLElement {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const instance = mount(Component, { target: host, props });
    flushSync();
    mounted.push({ instance: instance as Record<string, unknown>, host });
    return host;
  }

  afterEach(() => {
    while (mounted.length > 0) {
      const entry = mounted.pop();
      if (entry) {
        unmount(entry.instance);
        entry.host.remove();
      }
    }
  });

  it('eliminates <style>, @apply, hardcoded colors, and raw Tailwind palettes across all 10 Horizon-31 @svadmin/ui components', () => {
    for (const rel of HORIZON31_UI_ZERO_STYLE_COMPONENTS) {
      const fullPath = join(REPO_ROOT, 'packages/ui/src/components', rel);
      const src = readFileSync(fullPath, 'utf8');
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(src, `${rel} must not contain <style>`).not.toMatch(/<style\b/iu);
      expect(src, `${rel} must not contain @apply`).not.toContain('@apply');
      expect(src.split('\n').length, `${rel} must stay <= 800 lines`).toBeLessThanOrEqual(800);
      expect(withoutVars, `${rel} must not contain raw Tailwind color palettes`).not.toMatch(RAW_PALETTE_RE);
      expect(withoutVars, `${rel} must not contain hardcoded hex/rgb colors`).not.toMatch(HARDCODED_COLOR_RE);
    }
  });

  it('registers @theme inline keyframe animations in packages/ui/src/tailwind.css and cleans create-svadmin app.css blueprints', () => {
    const uiTailwind = readFileSync(join(REPO_ROOT, 'packages/ui/src/tailwind.css'), 'utf8');
    expect(uiTailwind).toContain('--animate-sv-top-progress');
    expect(uiTailwind).toContain('--animate-sv-marquee');
    expect(uiTailwind).toContain('--animate-sv-progress-sheen');

    for (const blueprint of ['product-workspace', 'customer-workspace']) {
      const appCss = readFileSync(
        join(REPO_ROOT, 'packages/create-svadmin/blueprints', blueprint, 'src/app.css'),
        'utf8',
      );
      expect(appCss).toContain('@layer base');
      expect(appCss).not.toMatch(HARDCODED_COLOR_RE);
    }

    for (const evFile of ['Demo.svelte', 'Draft.svelte']) {
      const evSrc = readFileSync(join(REPO_ROOT, 'packages/surface/evidence', evFile), 'utf8');
      expect(evSrc).not.toMatch(/<style\b/iu);
      expect(evSrc.replace(/--[A-Za-z0-9_-]+/gu, '')).not.toMatch(RAW_PALETTE_RE);
    }

    const streamdownFiles = collectSvelteFiles(
      join(REPO_ROOT, 'packages/ai-elements/vendor/streamdown'),
    );
    expect(streamdownFiles.length).toBeGreaterThanOrEqual(8);
    for (const sf of streamdownFiles) {
      const src = readFileSync(sf, 'utf8');
      expect(src, `${sf} must not contain <style>`).not.toMatch(/<style\b/iu);
      expect(src.replace(/--[A-Za-z0-9_-]+/gu, ''), `${sf} must not contain raw Tailwind palettes`).not.toMatch(
        RAW_PALETTE_RE,
      );
    }
  });

  it('renders pure-Tailwind Steps, Slider, RangeSlider, Progress, TopProgressBar, Marquee, and Menu interactively', () => {
    let activeStep = 1;
    const stepsHost = render(Steps, {
      current: 1,
      type: 'navigation',
      clickable: true,
      items: [
        { title: 'Audit', description: 'Scan CSS' },
        { title: 'Migrate', description: 'Tailwind v4' },
        { title: 'Verify', description: '8 Gates' },
      ],
      onChange: (idx: number) => {
        activeStep = idx;
      },
    });
    const navButtons = stepsHost.querySelectorAll('button');
    expect(navButtons.length).toBe(3);
    navButtons[2]?.click();
    flushSync();
    expect(activeStep).toBe(2);

    const sliderHost = render(Slider, {
      value: 40,
      min: 0,
      max: 100,
      marks: { 0: '0%', 50: '50%', 100: '100%' },
    });
    expect(sliderHost.querySelector('[role="slider"]')?.getAttribute('aria-valuenow')).toBe('40');

    const rangeHost = render(RangeSlider, {
      value: { min: 20, max: 80 },
      min: 0,
      max: 100,
    });
    expect(rangeHost.querySelectorAll('[role="slider"]').length).toBe(2);

    const progressHost = render(Progress, {
      value: 68,
      type: 'circle',
      size: 'mini',
    });
    expect(progressHost.querySelector('[role="progressbar"]')).toBeTruthy();

    const topBarHost = render(TopProgressBar, { indeterminate: true });
    expect(topBarHost.querySelector('[role="progressbar"]')).toBeTruthy();

    const marqueeHost = render(Marquee, {
      text: 'SVAdmin Tailwind v4',
      pauseOnHover: true,
      fade: true,
    });
    expect(marqueeHost.querySelector('[data-slot="marquee"]')).toBeTruthy();

    const menuHost = render(Menu, {
      mode: 'vertical',
      theme: 'dark',
      selected: 'overview',
      items: [{ id: 'overview', label: 'Overview' }],
    });
    expect(menuHost.querySelector('[data-svadmin-component="Menu"]')).toBeTruthy();
    expect(MenuItem).toBeTruthy();
    expect(SubMenu).toBeTruthy();

    const aiCss = readFileSync(
      join(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(aiCss).not.toMatch(HARDCODED_COLOR_RE);
  });
});
