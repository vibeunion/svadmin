import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ProFormInputTag,
  ProFormOtp,
  ProFormTags,
  ProFormTransfer,
  ProFormVerificationCode,
  ProList,
  TableDropdown,
} from '../index.js';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const HEX_OR_RGB_RE = /(?<![\w&])#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|\b(?:bg|text|border)-(?:white|black)\b/u;

function collectSvelteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSvelteFiles(full));
    } else if (entry.name.endsWith('.svelte') && !entry.name.includes('.test') && !entry.name.includes('.spec')) {
      out.push(full);
    }
  }
  return out;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-38 Lane 1: 100% Non-Engine Zero-<style> @svadmin/ui Closure, Enterprise/Flow/Editor Tailwind Unification & Enterprise ProControls', () => {
  it('enforces zero <style> across EVERY non-engine Svelte component in @svadmin/ui', () => {
    const uiComponentsDir = resolve(REPO_ROOT, 'packages/ui/src/components');
    const files = collectSvelteFiles(uiComponentsDir);
    expect(files.length).toBeGreaterThanOrEqual(700);

    const styleHolders = files
      .filter((file) => readFileSync(file, 'utf8').includes('<style'))
      .map((file) => file.replace(`${REPO_ROOT}/`, ''));

    expect(styleHolders).toEqual([]);

    for (const rel of [
      'packages/ui/src/components/ui/popup-portal.svelte',
      'packages/ui/src/components/ui/sheet/sheet.svelte',
      'packages/ui/src/components/DashboardView.svelte',
      'packages/ui/src/components/AutoTable.svelte',
      'packages/ui/src/components/AutoTableDesktopView.svelte',
      'packages/ui/src/components/AutoTableMobileList.svelte',
      'packages/ui/src/components/ThemeSettingsDrawer.svelte',
      'packages/ui/src/components/DatePicker.svelte',
      'packages/ui/src/components/Tour.svelte',
      'packages/ui/src/components/QueryFilter.svelte',
      'packages/ui/src/components/Layout.svelte',
      'packages/ui/src/components/PrintDocument.svelte',
      'packages/ui/src/components/Trigger.svelte',
      'packages/ui/src/components/ProDescriptions.svelte',
      'packages/ui/src/components/SvarDataGrid.svelte',
      'packages/ui/src/components/TableDropdown.svelte',
      'packages/ui/src/components/pro-form/ProFormOtp.svelte',
      'packages/ui/src/components/pro-form/ProFormTags.svelte',
      'packages/ui/src/components/pro-form/ProFormTransfer.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero <style>`).not.toContain('<style');
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('retires Kanban/Gantt child BEM from enterprise-components.css and publishes CSS-first tailwind.css entries for @svadmin/flow and @svadmin/editor', () => {
    const enterpriseCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui-enterprise/styles/enterprise-components.css'),
      'utf8',
    );
    expect(enterpriseCss.split('\n').length).toBeLessThanOrEqual(65);
    expect(enterpriseCss).not.toContain('svadmin-kanban__');
    expect(enterpriseCss).not.toContain('svadmin-gantt__');
    expect(enterpriseCss).not.toContain('.svadmin-gantt');
    expect(enterpriseCss).not.toContain('.svadmin-kanban');
    expect(enterpriseCss).toContain('PrintableReportLayout');
    for (const [relPath, hook] of [
      ['packages/ui-enterprise/src/components/GanttChart.svelte', 'svadmin-gantt'],
      ['packages/ui-enterprise/src/components/KanbanBoard.svelte', 'svadmin-kanban'],
    ] as const) {
      expect(readFileSync(resolve(REPO_ROOT, relPath), 'utf8')).toContain(hook);
    }

    expect(existsSync(resolve(REPO_ROOT, 'packages/flow/src/tailwind.css'))).toBe(true);
    expect(existsSync(resolve(REPO_ROOT, 'packages/editor/src/tailwind.css'))).toBe(true);

    const flowCss = readFileSync(resolve(REPO_ROOT, 'packages/flow/src/flow.css'), 'utf8');
    expect(flowCss).not.toContain('svadmin-flow-palette');
    expect(flowCss).not.toContain('text-align: start;');
    expect(readFileSync(resolve(REPO_ROOT, 'packages/flow/src/components/FlowCanvas.svelte'), 'utf8')).toContain('text-start');

    for (const rel of [
      'packages/ui-enterprise/src/components/GanttChart.svelte',
      'packages/ui-enterprise/src/components/KanbanBoard.svelte',
      'packages/ui-enterprise/src/components/HotkeysHelpModal.svelte',
      'packages/ui-enterprise/src/components/MediaGallery.svelte',
      'packages/editor/src/components/BubbleMenu.svelte',
      'packages/editor/src/components/FloatingMenu.svelte',
      'packages/ui/src/components/AdminApp.svelte',
      'packages/ui/src/components/Header.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src, `${rel} zero static inline style`).not.toMatch(/\bstyle="[^"{}]*"/u);
    }

    const aiComponentsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(aiComponentsCss.split('\n').length).toBeLessThanOrEqual(275);
    expect(aiComponentsCss).not.toMatch(HEX_OR_RGB_RE);
    expect(aiComponentsCss).not.toContain('@keyframes svadmin-ai-connection-dash');
    const aiTailwindCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/tailwind.css'),
      'utf8',
    );
    expect(aiTailwindCss).toContain('@keyframes svadmin-ai-connection-dash');
    const connectionSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/components/connection/Connection.svelte'),
      'utf8',
    );
    expect(connectionSrc).toContain('motion-safe:animate-[svadmin-ai-connection-dash_0.8s_linear_infinite]');
  });

  it('exports ProList at root and renders TableDropdown, ProFormOtp, ProFormTags, and ProFormTransfer with full interactive behavior', async () => {
    expect(ProList).toBeDefined();
    expect(ProFormVerificationCode).toBe(ProFormOtp);
    expect(ProFormInputTag).toBe(ProFormTags);

    const onSelect = vi.fn();
    const onCopy = vi.fn();
    const dropdownView = render(TableDropdown, {
      props: {
        ariaLabel: 'Row actions',
        menus: [
          { key: 'copy', name: 'Copy ID', copyable: true, copyText: 'row-42' },
          { key: 'archive', name: 'Archive', danger: true, divider: true },
        ],
        onSelect,
        onCopy,
      },
    });

    const trigger = dropdownView.getByRole('button', { name: 'Row actions' });
    await fireEvent.click(trigger);
    expect(dropdownView.getByRole('menu')).toBeTruthy();

    await fireEvent.click(dropdownView.getByRole('menuitem', { name: /Copy ID/u }));
    expect(onCopy).toHaveBeenCalledWith('row-42', expect.objectContaining({ key: 'copy' }));
    expect(onSelect).toHaveBeenCalledWith('copy', expect.objectContaining({ key: 'copy' }));

    const otpView = render(ProFormOtp, {
      props: { name: 'code', label: '2FA Code', length: 4, value: '12' },
    });
    expect(otpView.getByText('2FA Code')).toBeTruthy();

    const tagsView = render(ProFormTags, {
      props: { name: 'labels', label: 'Labels', value: ['alpha', 'beta'] },
    });
    expect(tagsView.getByText('Labels')).toBeTruthy();
    expect(tagsView.getByText('alpha')).toBeTruthy();

    const transferView = render(ProFormTransfer, {
      props: {
        name: 'roles',
        label: 'Assigned Roles',
        dataSource: [
          { key: 'r1', title: 'Viewer' },
          { key: 'r2', title: 'Editor' },
        ],
        value: ['r1'],
      },
    });
    expect(transferView.getByText('Assigned Roles')).toBeTruthy();
    expect(transferView.getByText('Viewer')).toBeTruthy();
    expect(transferView.getByText('Editor')).toBeTruthy();
  });
});
