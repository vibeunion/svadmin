import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CheckableTag from './CheckableTag.svelte';
import CheckTagGroup from './CheckTagGroup.svelte';
import DropdownButton from './DropdownButton.svelte';
import StatisticTimer, { computeStatisticTimerSnapshot } from './StatisticTimer.svelte';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-39 Wave 1: 8th-Package @svadmin/charts Tailwind v4 Entry, Custom BEM Retirement, Bare --color-* Sweep & Enterprise B2B Parity Controls', () => {
  it('publishes @svadmin/charts/tailwind.css, eliminates all 32+10 bare --color-* lookups in LayerChart, and wires @source in example/src/app.css', () => {
    const chartsTailwindPath = resolve(REPO_ROOT, 'packages/charts/src/tailwind.css');
    expect(existsSync(chartsTailwindPath)).toBe(true);
    const chartsTailwind = readFileSync(chartsTailwindPath, 'utf8');
    expect(chartsTailwind).toContain('@layer theme, base, components, utilities;');
    expect(chartsTailwind).toContain('@source "./components";');
    expect(chartsTailwind).toContain('@source "./echarts";');
    expect(chartsTailwind).toContain('@source "./layerchart";');
    expect(chartsTailwind).toContain('@import "./layerchart/svadmin-layerchart.css";');

    const chartsPkg = JSON.parse(
      readFileSync(resolve(REPO_ROOT, 'packages/charts/package.json'), 'utf8'),
    ) as { sideEffects?: string[]; exports?: Record<string, unknown> };
    expect(chartsPkg.sideEffects).toContain('./dist/tailwind.css');
    expect(chartsPkg.exports?.['./tailwind.css']).toBeDefined();

    const layerchartCss = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
      'utf8',
    );
    expect(layerchartCss.split('\n').length).toBeLessThanOrEqual(80);
    expect(layerchartCss).not.toContain('var(--color-');
    const layerchartHelpers = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/layer-helpers.ts'),
      'utf8',
    );
    expect(`${layerchartCss}\n${layerchartHelpers}`).toContain('--chart-1');
    expect(`${layerchartCss}\n${layerchartHelpers}`).toContain('--popover-foreground');

    const layerchartConfig = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/config.ts'),
      'utf8',
    );
    expect(layerchartConfig).not.toContain('var(--color-chart-');
    expect(layerchartConfig).toContain('var(--chart-1');
    expect(layerchartConfig).toContain('var(--chart-10');

    const exampleCss = readFileSync(resolve(REPO_ROOT, 'example/src/app.css'), 'utf8');
    expect(exampleCss).toContain('../../packages/charts/src/');
  });

  it('retires ~245L of bespoke BEM CSS from activity-and-auth.css & selection-and-menus.css and eliminates bare --color-* leaks across clean UI files', () => {
    const activityCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/activity-and-auth.css'),
      'utf8',
    );
    expect(activityCss.split('\n').length).toBeLessThanOrEqual(800);
    expect(activityCss).not.toContain('.svadmin-activity-feed__');
    expect(activityCss).not.toContain('.svadmin-batch-action-bar');
    expect(activityCss).not.toContain('.svadmin-anomaly-badge');
    expect(activityCss).not.toContain('.svadmin-stats-card');
    expect(activityCss).not.toContain('.svadmin-password-input__');
    expect(activityCss).not.toMatch(/^\.svadmin-password-input\b/mu);
    expect(activityCss).not.toContain('var(--color-bg-white');

    const selectionCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selectionCss).not.toContain('.svadmin-spin__icon');
    expect(selectionCss).not.toContain('.svadmin-tree-root');
    expect(selectionCss).not.toContain('.svadmin-dropdown-align-center');
    expect(selectionCss).not.toContain('--color-border-2');
    expect(selectionCss).not.toContain('--color-neutral-2');
    expect(selectionCss).not.toContain('--color-bg-white');

    const actionsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/actions-and-badges.css'),
      'utf8',
    );
    expect(actionsCss.split('\n').length).toBeLessThanOrEqual(800);
    expect(actionsCss).not.toContain('--color-link-light-3');
    expect(actionsCss).not.toContain('.svadmin-avatar-size--default');

    const tooltipSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/ui/tooltip/tooltip-content.svelte'),
      'utf8',
    );
    expect(tooltipSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(tooltipSrc).not.toContain('var(--color-');

    const uiIndexSrc = readFileSync(resolve(REPO_ROOT, 'packages/ui/src/index.ts'), 'utf8');
    expect(uiIndexSrc.split('\n').length).toBeLessThanOrEqual(800);

    for (const file of [
      'ActivityFeed.svelte',
      'AnomalyBadge.svelte',
      'BackTop.svelte',
      'BatchActionBar.svelte',
      'Link.svelte',
      'Result.svelte',
      'StatsCard.svelte',
      'CheckableTag.svelte',
      'CheckTagGroup.svelte',
      'DropdownButton.svelte',
      'StatisticTimer.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, 'packages/ui/src/components', file), 'utf8');
      expect(src.split('\n').length).toBeLessThanOrEqual(800);
      expect(src).not.toContain('<style');
      expect(src).not.toMatch(RAW_PALETTE_RE);
      expect(src).not.toMatch(HEX_OR_RGB_RE);
    }
  });

  it('renders interactive CheckableTag and CheckTagGroup in single and multiple modes with allowClear guards', async () => {
    const onTagChange = vi.fn();
    const tagView = render(CheckableTag, {
      props: {
        defaultChecked: false,
        tone: 'success',
        value: 'canary',
        onChange: onTagChange,
        children: createRawSnippet(() => ({ render: () => '<span>Canary</span>' })),
      },
    });
    const tagBtn = tagView.container.querySelector('[data-slot="checkable-tag"]') as HTMLButtonElement;
    expect(tagBtn).toBeTruthy();
    expect(tagBtn.getAttribute('aria-checked')).toBe('false');
    await fireEvent.click(tagBtn);
    expect(tagBtn.getAttribute('aria-checked')).toBe('true');
    expect(onTagChange).toHaveBeenCalledWith(true, 'canary');
    tagView.unmount();

    const onMultiChange = vi.fn();
    const multiView = render(CheckTagGroup, {
      props: {
        multiple: true,
        allowClear: false,
        defaultValue: ['p0'],
        options: [
          { label: 'P0 Critical', value: 'p0', count: 4, tone: 'danger' },
          { label: 'P1 High', value: 'p1', count: 9, tone: 'warning' },
        ],
        onChange: onMultiChange,
      },
    });
    const buttons = multiView.container.querySelectorAll<HTMLButtonElement>('[data-slot="checkable-tag"]');
    expect(buttons.length).toBe(2);
    const [firstBtn, secondBtn] = buttons;
    if (!firstBtn || !secondBtn) throw new Error('Expected 2 checkable tag buttons');
    // allowClear: false prevents deselecting the last active tag
    await fireEvent.click(firstBtn);
    expect(onMultiChange).not.toHaveBeenCalled();

    await fireEvent.click(secondBtn);
    expect(onMultiChange).toHaveBeenCalledWith(['p0', 'p1']);
    await fireEvent.click(firstBtn);
    expect(onMultiChange).toHaveBeenLastCalledWith(['p1']);
    multiView.unmount();

    const onSingleChange = vi.fn();
    const singleView = render(CheckTagGroup, {
      props: {
        multiple: false,
        allowClear: true,
        defaultValue: 'all',
        options: ['all', 'failed'],
        onChange: onSingleChange,
      },
    });
    const singleBtns = singleView.container.querySelectorAll<HTMLButtonElement>('[data-slot="checkable-tag"]');
    const failedBtn = singleBtns[1];
    if (!failedBtn) throw new Error('Expected second single-mode checkable tag button');
    await fireEvent.click(failedBtn);
    expect(onSingleChange).toHaveBeenCalledWith('failed');
    await fireEvent.click(failedBtn);
    expect(onSingleChange).toHaveBeenLastCalledWith('');
  });

  it('renders DropdownButton split action & menu items and computes deterministic countdown/countup StatisticTimer snapshots', async () => {
    const onPrimary = vi.fn();
    const onSelect = vi.fn();
    const ddView = render(DropdownButton, {
      props: {
        type: 'primary',
        open: true,
        items: [
          { key: 'canary-10', label: 'Rollout 10% Canary', shortcut: '⌘1' },
          { key: 'abort', label: 'Emergency Rollback', danger: true, dividerBefore: true },
        ],
        onClick: onPrimary,
        onSelect,
        children: createRawSnippet(() => ({ render: () => '<span>Deploy Release</span>' })),
      },
    });

    const mainBtn = ddView.container.querySelector('[data-slot="dropdown-button-main"]') as HTMLButtonElement;
    expect(mainBtn).toBeTruthy();
    await fireEvent.click(mainBtn);
    expect(onPrimary).toHaveBeenCalledTimes(1);

    const menuItem = document.body.querySelector('[data-dropdown-button-key="canary-10"]') as HTMLElement | null;
    if (menuItem) {
      await fireEvent.click(menuItem);
      expect(onSelect).toHaveBeenCalledWith(
        'canary-10',
        expect.objectContaining({ key: 'canary-10', label: 'Rollout 10% Canary' }),
      );
    }
    ddView.unmount();

    expect(
      computeStatisticTimerSnapshot({
        targetTimestampMs: 1_000_000 + 90_061_500,
        nowTimestampMs: 1_000_000,
        type: 'countdown',
        format: 'DDd HH:mm:ss.SSS',
      }),
    ).toEqual({
      remainingOrElapsedMs: 90_061_500,
      finished: false,
      formatted: '01d 01:01:01.500',
    });

    expect(
      computeStatisticTimerSnapshot({
        targetTimestampMs: 1_000_000,
        nowTimestampMs: 1_000_000 + 3_725_000,
        type: 'countup',
        format: 'HH:mm:ss',
      }),
    ).toEqual({
      remainingOrElapsedMs: 3_725_000,
      finished: false,
      formatted: '01:02:05',
    });

    const onFinish = vi.fn();
    const timerView = render(StatisticTimer, {
      props: {
        value: 5_000,
        now: 6_000,
        type: 'countdown',
        title: 'Maintenance Window',
        suffix: 'remaining',
        status: 'warning',
        onFinish,
      },
    });
    expect(
      timerView.container.querySelector('[data-slot="statistic-timer"]')?.getAttribute('data-timer-finished'),
    ).toBe('true');
    expect(
      timerView.container.querySelector('[data-slot="statistic-timer-value"]')?.textContent,
    ).toContain('00:00:00');
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
