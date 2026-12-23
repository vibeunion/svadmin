import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AutoTableColumnHead from './AutoTableColumnHead.svelte';
import CheckCardGroup from './CheckCardGroup.svelte';
import ResultTemplate from './templates/ResultTemplate.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-24 Lane 1: Custom CSS Cleanup & Pure-Tailwind Migration Across 26 @svadmin/ui Components', () => {
  it('enforces zero <style> blocks and zero hardcoded template color literals across all 26 migrated @svadmin/ui components (100% templates/ directory closure)', () => {
    const strictComponents = [
      './AutoTableColumnHead.svelte',
      './CheckCardGroup.svelte',
      './ConfigurationPage.svelte',
      './FilterBuilder.svelte',
      './Grid.svelte',
      './MediaPlayer.svelte',
      './NotificationHost.svelte',
      './PagePattern.svelte',
      './RelationPicker.svelte',
      './VideoPlayer.svelte',
      './content/FileBrowser.svelte',
      './fields/ImagesField.svelte',
      './templates/AdvancedDetailTemplate.svelte',
      './templates/AdvancedFormTemplate.svelte',
      './templates/BasicDetailTemplate.svelte',
      './templates/CardListTemplate.svelte',
      './templates/MonitorTemplate.svelte',
      './templates/MultiDimensionAnalysisTemplate.svelte',
      './templates/ProfileTemplate.svelte',
      './templates/ResultTemplate.svelte',
      './templates/SearchTableTemplate.svelte',
      './templates/TemplatePageShell.svelte',
      './templates/UserInfoTemplate.svelte',
      './templates/UserSettingsTemplate.svelte',
      './templates/WorkplaceTemplate.svelte',
    ];

    for (const rel of strictComponents) {
      const src = readFile(rel);
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
    }

    const captchaSrc = readFile('./SliderCaptcha.svelte');
    expect(captchaSrc).not.toContain('<style');
    const captchaTemplate = captchaSrc.split('</script>').at(-1) ?? '';
    expect(captchaTemplate).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(captchaTemplate).not.toMatch(/\brgba?\(/iu);
    expect(captchaTemplate).not.toContain('bg-black');
    expect(captchaTemplate).not.toContain('text-white');
  });

  it('renders pure-Tailwind CheckCardGroup responsive CSS-variable grid and toggles multi-select cards (h24-1)', async () => {
    const onchange = vi.fn();
    const view = render(CheckCardGroup, {
      multiple: true,
      columns: { xs: 1, md: 2, xl: 3 },
      defaultValue: ['std'],
      options: [
        { value: 'std', title: 'Standard Cluster', description: '2 replicas' },
        { value: 'ha', title: 'HA Cluster', description: '3 multi-AZ replicas' },
      ],
      onchange,
    });

    const group = view.getByRole('group');
    expect(group.getAttribute('style')).toContain('--ccg-cols-xs: 1');
    expect(group.getAttribute('style')).toContain('--ccg-cols-md: 2');
    expect(group.getAttribute('style')).toContain('--ccg-cols-xl: 3');

    const haButton = view.getByText('HA Cluster').closest('[role="checkbox"]');
    if (!(haButton instanceof HTMLElement)) {
      throw new Error('Expected HA Cluster checkbox card');
    }
    await fireEvent.click(haButton);
    expect(onchange).toHaveBeenCalledWith(['std', 'ha']);
  });

  it('renders pure-Tailwind AutoTableColumnHead dual border-triangle sort carets and preserves active sort indicator (h24-2)', async () => {
    const onToggleSort = vi.fn();
    const view = render(AutoTableColumnHead, {
      columnId: 'latencyMs',
      field: { key: 'latencyMs', label: 'P95 Latency', type: 'number' },
      canSort: true,
      sortDirection: 'asc',
      onToggleSort,
    });

    const ascCaret = view.container.querySelector('[data-sort-caret="up"]');
    const descCaret = view.container.querySelector('[data-sort-caret="down"]');
    expect(ascCaret).not.toBeNull();
    expect(descCaret).not.toBeNull();
    expect(ascCaret?.getAttribute('style')).toContain('border-bottom-color: var(--primary);');

    const sortBtn = view.getByRole('button', { name: /P95 Latency/iu });
    await fireEvent.click(sortBtn);
    expect(onToggleSort).toHaveBeenCalledTimes(1);
  });

  it('renders pure-Tailwind ResultTemplate failure reason cards and dispatches remediation callbacks (h24-3)', async () => {
    const onFix = vi.fn();
    const onPrimary = vi.fn();
    const view = render(ResultTemplate, {
      status: 'failure',
      title: 'Deployment Verification Failed',
      subtitle: 'Pre-flight migration gate blocked rollout.',
      failureReasons: [
        {
          label: 'Replica lag exceeded 200ms threshold',
          actionLabel: 'Inspect Replica',
          onclick: onFix,
        },
      ],
      primaryAction: { label: 'Retry Rollout', onclick: onPrimary },
    });

    expect(view.getByText('Replica lag exceeded 200ms threshold')).toBeTruthy();
    await fireEvent.click(view.getByRole('button', { name: 'Inspect Replica' }));
    expect(onFix).toHaveBeenCalledTimes(1);
    await fireEvent.click(view.getByRole('button', { name: 'Retry Rollout' }));
    expect(onPrimary).toHaveBeenCalledTimes(1);
  });
});
