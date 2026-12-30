import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../../test/read-resolved-css.js';
import { resolve } from 'node:path';
import { resetContext } from '@svadmin/core';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n';
import AutoTable from './AutoTable.svelte';
import Cascader from './Cascader.svelte';
import EditableTable from './EditableTable.svelte';
import Tree from './Tree.svelte';
import TreeTable from './TreeTable.svelte';
import VirtualTable from './VirtualTable.svelte';
import { exportFullComponentTokensDTCG, parseImportedThemeTokens } from '../theme-token-export.js';
import { COMPONENT_TOKEN_REGISTRY } from '../component-tokens.js';
import { generateScaffoldSource, parseScaffoldArgs } from '../../../../scripts/svadmin-scaffold';

afterEach(() => {
  cleanup();
  resetContext();
});

describe('Round 5 (P0): Neutral outline buttons and filled .svadmin-select CSS', () => {
  it('uses neutral border and foreground tokens for clean-flat outline buttons and filled tokens for .svadmin-select', () => {
    const legacyCss = `${readFileSync(resolve(import.meta.dirname, '../styles/base.css'), 'utf8')}\n${readResolvedCssFile(resolve(import.meta.dirname, '../styles/anatomy.css'))}`;

    const recipeSrc = readFileSync(resolve(import.meta.dirname, '../recipes.ts'), 'utf8');
    expect(recipeSrc).toContain('[.layout-clean-flat_&]:border-[var(--svadmin-border-strong,var(--border))]');
    expect(recipeSrc).toContain(
      '[.layout-clean-flat_&]:enabled:not-aria-disabled:not-data-[disabled]:hover:border-[var(--svadmin-border-hover,var(--border))]',
    );
    expect(recipeSrc).toContain(
      '[.layout-clean-flat_&]:enabled:not-aria-disabled:not-data-[disabled]:hover:bg-[var(--svadmin-fill-2,var(--muted))]',
    );
    const selectRecipeLine = recipeSrc.split('\n').find((line) => line.includes('svadmin-select ')) ?? '';
    expect(selectRecipeLine).toContain('[.layout-clean-flat[data-theme=default]_&]:bg-card');
    expect(selectRecipeLine).toContain(
      'bg-[var(--svadmin-select-bg,var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted))))]',
    );
    expect(selectRecipeLine).toContain('dark:bg-[image:url(');
    expect(legacyCss).toContain('[data-svadmin-sidebar]');
    const tableSource = readFileSync(resolve(import.meta.dirname, './ui/table/table.svelte'), 'utf8');
    expect(tableSource).toContain('[&_thead]:print:table-header-group');
    const sidebarSource = readFileSync(resolve(import.meta.dirname, './Sidebar.svelte'), 'utf8');
    expect(sidebarSource).toContain('print:hidden');
  });
});

describe('Round 5 (P1): AutoTable keyboard row navigation', () => {
  it('moves focus across rows with ArrowDown/ArrowUp and triggers onRowClick on Enter', async () => {
    const onRowClick = vi.fn();
    const view = renderWithI18n(AutoTable, {
      resourceName: 'kbd_rows',
      fieldDefs: [
        { key: 'id', label: 'ID', type: 'text' },
        { key: 'name', label: 'Name', type: 'text' },
      ],
      dataSource: [
        { id: 'r1', name: 'First' },
        { id: 'r2', name: 'Second' },
        { id: 'r3', name: 'Third' },
      ],
      onRowClick,
    });

    await waitFor(() => {
      expect(view.container.querySelector('tbody tr[data-row-id="r1"]')).not.toBeNull();
    });

    const row1 = view.container.querySelector<HTMLElement>('tbody tr[data-row-id="r1"]');
    const row2 = view.container.querySelector<HTMLElement>('tbody tr[data-row-id="r2"]');
    if (!row1 || !row2) throw new Error('Expected rows r1 and r2');

    row1.focus();
    await fireEvent.keyDown(row1, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(row2);

    await fireEvent.keyDown(row2, { key: 'Enter' });
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0]?.[0]).toMatchObject({ id: 'r2', name: 'Second' });

    await fireEvent.keyDown(row2, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(row1);
  });
});

describe('Round 5 (P1): Cascader virtual scrolling', () => {
  it('virtualizes large option columns so rendered DOM buttons stay bounded', () => {
    const largeOptions = Array.from({ length: 200 }, (_, idx) => ({
      value: `opt-${idx}`,
      label: `Option ${idx}`,
    }));

    const { container } = render(Cascader, {
      props: {
        mode: 'panel',
        options: largeOptions,
        virtual: true,
        virtualItemHeight: 32,
      },
    });

    const col = container.querySelector<HTMLElement>('[data-cascader-column="0"]');
    expect(col?.getAttribute('data-cascader-virtual')).toBe('true');
    const renderedButtons = container.querySelectorAll('[data-cascader-option]').length;
    expect(renderedButtons).toBeGreaterThan(0);
    expect(renderedButtons).toBeLessThan(40);
  });
});

describe('Round 5 (P1): Tree imperative scrollTo(key)', () => {
  it('auto-expands ancestors, scrolls to deep target node, and returns false for unknown keys', async () => {
    const scrollSpy = vi.fn();
    const origScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollSpy;
    try {
      const { component, container } = render(Tree, {
        props: {
          nodes: [
            {
              id: 'root',
              label: 'Root',
              children: [
                {
                  id: 'branch',
                  label: 'Branch',
                  children: [{ id: 'deep-leaf', label: 'Deep Leaf' }],
                },
              ],
            },
          ],
        },
      });

      expect(container.querySelector('[data-tree-node-id="deep-leaf"]')).toBeNull();
      const treeApi = component as unknown as {
        scrollTo: (
          key: string,
          opts?: { expandAncestors?: boolean; align?: 'start' | 'center' | 'end' | 'nearest' },
        ) => Promise<boolean>;
      };
      const found = await treeApi.scrollTo('deep-leaf', { align: 'center' });
      expect(found).toBe(true);
      expect(container.querySelector('[data-tree-node-id="deep-leaf"]')).not.toBeNull();
      expect(scrollSpy).toHaveBeenCalledWith({ block: 'center' });

      const missing = await treeApi.scrollTo('does-not-exist');
      expect(missing).toBe(false);
    } finally {
      Element.prototype.scrollIntoView = origScrollIntoView;
    }
  });
});

describe('Round 5 (P1): Unified horizontal sticky scroll host across specialized tables', () => {
  it('applies svadmin-sticky-scroll-host class to EditableTable, TreeTable, and VirtualTable', () => {
    const eView = render(EditableTable, {
      props: {
        columns: [{ key: 'name', label: 'Name', type: 'text' }],
        data: [{ id: 1, name: 'A' }],
      },
    });
    expect(eView.container.querySelector('.svadmin-sticky-scroll-host')).not.toBeNull();

    const tView = render(TreeTable, {
      props: {
        columns: [{ key: 'name', label: 'Name' }],
        data: [{ id: '1', name: 'Root' }],
      },
    });
    expect(tView.container.querySelector('.svadmin-sticky-scroll-host')).not.toBeNull();

    const vView = render(VirtualTable, {
      props: {
        columns: [{ key: 'name', label: 'Name', fixed: 'left' }],
        items: [{ id: '1', name: 'Row 1' }],
      },
    });
    expect(vView.container.querySelector('.svadmin-sticky-scroll-host')).not.toBeNull();
  });
});

describe('Round 5 (P2): W3C DTCG full 54-token export/import and CLI scaffold', () => {
  it('exports all 54 component tokens in W3C DTCG format and round-trips surfaceStyle/navigation', () => {
    const json = exportFullComponentTokensDTCG({
      customBrandColor: '#165DFF',
      borderRadiusPx: 4,
      fontSizePx: 14,
      surfaceStyle: 'carded',
      navigation: 'mix',
      componentTokens: { buttonRadius: '2px' },
    });
    const parsed = JSON.parse(json) as {
      $schema: string;
      componentRegistry: Record<string, Record<string, unknown>>;
    };
    expect(parsed.$schema).toContain('designtokens.org');
    const totalExported = Object.values(parsed.componentRegistry).reduce(
      (sum, grp) => sum + Object.keys(grp).length,
      0,
    );
    expect(totalExported).toBe(COMPONENT_TOKEN_REGISTRY.length);

    const imported = parseImportedThemeTokens(json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.patch.surfaceStyle).toBe('carded');
      expect(imported.patch.navigation).toBe('mix');
      expect(imported.patch.customBrandColor).toBe('#165DFF');
      expect(imported.patch.componentTokens?.buttonRadius).toBe('2px');
    }
  });

  it('generates valid Svelte 5 page scaffolds for all 5 template types', () => {
    const args = parseScaffoldArgs(['--type', 'search-table', '--resource', 'invoices', '--dry-run']);
    expect(args.type).toBe('search-table');
    expect(args.dryRun).toBe(true);

    for (const type of ['search-table', 'step-form', 'detail', 'workplace', 'crud'] as const) {
      const code = generateScaffoldSource({ type, name: 'TestPage', resource: 'invoices' });
      expect(code).toContain("from '@svadmin/ui'");
      expect(code).toContain('<PageContainer');
      expect(code).not.toMatch(/#[0-9a-fA-F]{6}/);
    }
  });
});
