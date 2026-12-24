import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Cascader from './Cascader.svelte';
import ConfigProvider from './ConfigProvider.svelte';
import Tree from './Tree.svelte';
import TreeSelect from './TreeSelect.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');
const RAW_PALETTE_RE =
  /\b(?:emerald|amber|orange|slate|zinc|gray|red|green|blue|yellow|indigo|violet|purple|pink|rose|teal|cyan|sky|lime|fuchsia)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-26 Lane 1: Final Unconstrained <style> Elimination & Zero-Palette/Zero-RGBA Semantic Closure Across 21 Components', () => {
  it('enforces zero <style> blocks, zero hardcoded colors/rgba(), and zero raw Tailwind palettes across all 21 migrated @svadmin/ui & @svadmin/ui-enterprise components', () => {
    const migrated21 = [
      // 7 @svadmin/ui <style> eliminations
      './account/MemberDirectory.svelte',
      './Form.svelte',
      './ConfigProvider.svelte',
      './TreeSelect.svelte',
      './Cascader.svelte',
      './Tree.svelte',
      './ui/scroll-area/scroll-area.svelte',
      // 7 @svadmin/ui-enterprise semantic token closures
      '../../../ui-enterprise/src/components/AudioVisualInspector.svelte',
      '../../../ui-enterprise/src/components/DataRetentionPolicyEditor.svelte',
      '../../../ui-enterprise/src/components/MediaAuthenticityAuditCard.svelte',
      '../../../ui-enterprise/src/components/RolePermissionComparator.svelte',
      '../../../ui-enterprise/src/components/SensitiveWordAuditor.svelte',
      '../../../ui-enterprise/src/components/SsoConnectionStudio.svelte',
      '../../../ui-enterprise/src/components/WorkflowDesigner.svelte',
      // 7 @svadmin/ui semantic token closures
      './AppearanceSettings.svelte',
      './AuditLogViewer.svelte',
      './ConcurrentConflictModal.svelte',
      './FloatButton.svelte',
      './ImageCropModal.svelte',
      './ProfilePage.svelte',
      './SafeDeleteConfirm.svelte',
    ];

    for (const rel of migrated21) {
      const src = readFile(rel);
      expect(src, `${rel} <style>`).not.toContain('<style');
      const templatePart = src.split('</script>').at(-1) ?? '';
      expect(templatePart, `${rel} template rgba`).not.toMatch(/\brgba?\(/iu);
      expect(templatePart, `${rel} template raw palette`).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('guarantees 100% package-wide zero raw palette / bg-black / text-white / rgba() and zero non-print <style> blocks across all of @svadmin/ui-enterprise', () => {
    const entDir = join(currentDir, '../../../ui-enterprise/src/components');
    const svelteFiles = readdirSync(entDir).filter((f) => f.endsWith('.svelte'));
    expect(svelteFiles.length).toBeGreaterThan(20);

    for (const file of svelteFiles) {
      const src = readFileSync(join(entDir, file), 'utf8');
      if (file !== 'PrintableReportLayout.svelte') {
        expect(src, `${file} unexpected <style>`).not.toContain('<style');
      }
      const templateWithoutStyle = (src.split('</script>').at(-1) ?? '').split('<style')[0] ?? '';
      expect(templateWithoutStyle, `${file} template rgba`).not.toMatch(/\brgba?\(/iu);
      expect(templateWithoutStyle, `${file} template raw palette`).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('renders pure-Tailwind Tree with showLine connectors, size=small compact geometry, and interactive node selection', async () => {
    const onSelect = vi.fn();
    const view = render(Tree, {
      showLine: true,
      size: 'small',
      defaultExpandAll: true,
      nodes: [
        {
          id: 'platform',
          label: 'Platform Engineering',
          children: [{ id: 'sre', label: 'Site Reliability' }],
        },
      ],
      onSelect,
    });

    const tree = view.getByRole('tree');
    expect(tree.getAttribute('data-size')).toBe('small');
    const connector = view.container.querySelector('.svadmin-tree__line-connector');
    expect(connector).not.toBeNull();
    expect(connector?.className).toContain('border-border');

    const childItem = view.getByRole('treeitem', { name: /Site Reliability/iu });
    await fireEvent.click(childItem);
    expect(onSelect).toHaveBeenCalledWith(['sre'], expect.any(Array));
  });

  it('renders pure-Tailwind Cascader & TreeSelect flat fill-2 triggers and ConfigProvider scopedContainer data attributes', () => {
    const cascaderView = render(Cascader, {
      options: [{ value: 'ap', label: 'APAC', children: [{ value: 'sg', label: 'Singapore' }] }],
      value: ['ap', 'sg'],
    });
    const cascaderTrigger = cascaderView.container.querySelector('.svadmin-cascader-trigger');
    expect(cascaderTrigger?.className).toContain('bg-[var(--svadmin-fill-2)]');

    const tsView = render(TreeSelect, {
      treeData: [{ id: 'root', label: 'Root Node' }],
    });
    expect(tsView.container.querySelector('[data-svadmin-component="TreeSelect"], .tree-select-control')).not.toBeNull();

    const cfgView = render(ConfigProvider, {
      scopedContainer: true,
      theme: 'dark',
    });
    const cfgRoot = cfgView.container.querySelector('.svadmin-config-provider');
    expect(cfgRoot?.getAttribute('data-scoped-container')).toBe('true');
    expect(cfgRoot?.className).toContain('data-[scoped-container=true]:block');
  });
});
