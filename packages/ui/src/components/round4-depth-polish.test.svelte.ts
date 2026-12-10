import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, waitFor } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { resetContext } from '@svadmin/core';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n';
import AutoTable from './AutoTable.svelte';

afterEach(() => {
  cleanup();
  resetContext();
});

function walkSvelteFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkSvelteFiles(full, acc);
    } else if (entry.endsWith('.svelte')) {
      acc.push(full);
    }
  }
  return acc;
}

describe('Round 4: Cross-layer Tailwind .hidden responsive collision guard', () => {
  it('ensures no @svadmin/ui component pairs hidden with sm/md/lg/xl display utilities in the same class expression', () => {
    const componentsRoot = resolve(import.meta.dirname);
    const files = walkSvelteFiles(componentsRoot);
    const pattern = /(?<!-)\bhidden\b[^"'\n]*\b(?:sm|md|lg|xl):(?:flex|grid|block|inline-flex|inline-block|inline|table-cell)(?!-)/;
    const offenders: string[] = [];

    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      const lines = source.split('\n');
      lines.forEach((line, idx) => {
        if (pattern.test(line)) {
          offenders.push(`${file.slice(componentsRoot.length + 1)}:${idx + 1}`);
        }
      });
    }

    expect(offenders).toEqual([]);
  });
});

describe('Round 4: AutoTable columnEmptyText and per-column emptyText', () => {
  it('renders table-level columnEmptyText for null/undefined/empty values and respects per-column override or false', async () => {
    const view = renderWithI18n(AutoTable, {
      resourceName: 'empty_text_items',
      columnEmptyText: '-',
      fieldDefs: [
        { key: 'id', label: 'ID', type: 'text' },
        { key: 'owner', label: 'Owner', type: 'text' },
        { key: 'notes', label: 'Notes', type: 'text', emptyText: 'N/A' },
        { key: 'raw', label: 'Raw', type: 'text', emptyText: false },
      ],
      dataSource: [
        { id: '1', owner: null, notes: '' },
        { id: '2', owner: 'Alice', notes: 'Checked', raw: 'ok' },
      ],
    });

    await waitFor(() => {
      expect(view.container.querySelector('tbody tr[data-row-id="1"]')).not.toBeNull();
    });

    const row1 = view.container.querySelector<HTMLElement>('tbody tr[data-row-id="1"]');
    if (!row1) throw new Error('Expected row 1');

    const ownerCell = row1.querySelector<HTMLElement>('td[data-svadmin-field="owner"]');
    const notesCell = row1.querySelector<HTMLElement>('td[data-svadmin-field="notes"]');
    const rawCell = row1.querySelector<HTMLElement>('td[data-svadmin-field="raw"]');

    expect(ownerCell?.querySelector('[data-svadmin-cell-empty]')?.textContent).toBe('-');
    expect(notesCell?.querySelector('[data-svadmin-cell-empty]')?.textContent).toBe('N/A');
    expect(rawCell?.querySelector('[data-svadmin-cell-empty]')).toBeNull();

    const row2 = view.container.querySelector<HTMLElement>('tbody tr[data-row-id="2"]');
    expect(row2?.querySelector('td[data-svadmin-field="owner"]')?.textContent).toContain('Alice');
    expect(row2?.querySelector('td[data-svadmin-field="notes"]')?.textContent).toContain('Checked');
  });
});
