import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import Collapse from './Collapse.svelte';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const STATIC_INLINE_STYLE_ATTR_RE = /\bstyle="[^"{}]*"/u;

function textSnippet(text: string) {
  return createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));
}

afterEach(() => {
  cleanup();
});

describe('Horizon-37 Lane 1: Zero-<style> Collapse Closure, LayerChart Dead Tooltip BEM Retirement, Editor Inline Style Elimination & Zero Bare --color-*', () => {
  it('retires the final non-engine <style> block in @svadmin/ui (Collapse.svelte) and renders split, ghost, borderless, size, and nativeDetails modes purely via Tailwind CSS v4', async () => {
    for (const relPath of [
      'packages/ui/src/components/Collapse.svelte',
      'packages/ui/src/components/CollapseItem.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length, `${relPath} must stay <= 800L`).toBeLessThanOrEqual(800);
      expect(src).not.toContain('<style');
      expect(src).not.toMatch(HEX_OR_RGB_RE);
      expect(src).not.toMatch(RAW_PALETTE_RE);
    }

    const view = render(Collapse, {
      props: {
        accordion: true,
        split: true,
        size: 'small',
        defaultActiveKey: ['sec-1'],
        items: [
          {
            key: 'sec-1',
            header: 'Network Security',
            extra: textSnippet('Active'),
            content: textSnippet('FORCE RLS and mTLS enabled.'),
          },
          {
            key: 'sec-2',
            header: 'Edge Caching',
            content: textSnippet('PoP shield active across 14 regions.'),
          },
        ],
      },
    });

    const root = view.container.querySelector('.svadmin-collapse');
    expect(root).not.toBeNull();
    expect(root?.getAttribute('data-split')).toBe('true');
    expect(root?.className).toContain('flex');
    expect(view.getByText('FORCE RLS and mTLS enabled.')).toBeTruthy();

    const triggers = view.container.querySelectorAll('.svadmin-collapse__trigger');
    expect(triggers.length).toBe(2);
    const secondTrigger = triggers[1];
    if (!secondTrigger) throw new Error('Expected second collapse trigger');
    await fireEvent.click(secondTrigger);
    expect(view.getByText('PoP shield active across 14 regions.')).toBeTruthy();
  });

  it('zeros literal rgb() shadows in NativeCustomizableSelect and SvarDataGrid and retires 24L plain base trigger CSS outside @supports', () => {
    for (const relPath of [
      'packages/ui/src/components/NativeCustomizableSelect.svelte',
      'packages/ui/src/components/SvarDataGrid.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length, `${relPath} must stay <= 800L`).toBeLessThanOrEqual(800);
      expect(src).not.toMatch(/rgba?\s*\(/u);
    }

    const selectSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/NativeCustomizableSelect.svelte'),
      'utf8',
    );
    expect(selectSrc).not.toContain('<style');
    const selectionCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selectionCss).not.toContain('@supports (appearance: base-select)');
    expect(selectSrc).toContain('supports-[appearance:base-select]:[appearance:base-select]');
    expect(selectSrc).toContain('supports-[appearance:base-select]:[&::picker(select)]:[appearance:base-select]');
    expect(selectSrc).toContain('shadow-[var(--svadmin-shadow-popup,var(--shadow-overlay))]');
  });

  it('retires 66L orphaned .svadmin-layerchart-tooltip* BEM CSS and bare var(--color-surface-content) in @svadmin/charts plus inline cursor styles', () => {
    const chartCss = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
      'utf8',
    );
    expect(chartCss.split('\n').length).toBeLessThanOrEqual(95);
    expect(chartCss).toContain('@layer components');
    expect(chartCss).not.toContain('svadmin-layerchart-tooltip');
    expect(chartCss).not.toContain('var(--color-surface-content)');
    expect(chartCss).not.toMatch(HEX_OR_RGB_RE);

    for (const relPath of [
      'packages/charts/src/components/GraphChart.svelte',
      'packages/charts/src/components/SunburstChart.svelte',
      'packages/charts/src/components/TreemapChart.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length).toBeLessThanOrEqual(800);
      expect(src).not.toContain('style="cursor:');
    }
  });

  it('eliminates all 39 static layout inline style="..." attributes across @svadmin/editor Toolbar, ImageUpload, TableMenu, and ColorPicker and removes hardcoded JetBrains Mono', () => {
    const editorCss = readFileSync(
      resolve(REPO_ROOT, 'packages/editor/src/styles/editor.css'),
      'utf8',
    );
    expect(editorCss.split('\n').length).toBeLessThanOrEqual(800);
    expect(editorCss).toContain('@layer components');
    expect(editorCss).not.toContain('JetBrains Mono');
    expect(editorCss).not.toMatch(HEX_OR_RGB_RE);

    for (const relPath of [
      'packages/editor/src/components/Toolbar.svelte',
      'packages/editor/src/components/ImageUpload.svelte',
      'packages/editor/src/components/TableMenu.svelte',
      'packages/editor/src/components/ColorPicker.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length, `${relPath} must stay <= 800L`).toBeLessThanOrEqual(800);
      expect(src).not.toContain('<style');
      expect(
        src,
        `${relPath} must not retain static inline style="..." layout attributes`,
      ).not.toMatch(STATIC_INLINE_STYLE_ATTR_RE);
    }
  });

  it('eliminates bare --color-* legacy variables and static inline styles across migrated @svadmin/ui, @svadmin/ui-enterprise, and @svadmin/ai-elements files', () => {
    for (const relPath of [
      'packages/ui/src/components/Spin.svelte',
      'packages/ui/src/components/Image.svelte',
      'packages/ui/src/components/LayoutSider.svelte',
      'packages/ui/src/components/Menu.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length).toBeLessThanOrEqual(800);
      expect(src).not.toMatch(
        /--color-(?:spin-layer-bg|mask-bg|bg-white|menu-dark-bg|menu-dark-hover|white)\b/u,
      );
    }

    for (const relPath of [
      'packages/ui/src/components/AutoTableColumnHead.svelte',
      'packages/ui/src/components/Breadcrumbs.svelte',
      'packages/ui/src/components/NotificationDrawer.svelte',
      'packages/ui/src/components/ThemeDesignLabPanel.svelte',
      'packages/ui/src/components/fields/ArrayField.svelte',
      'packages/ui/src/components/ui/button/button.svelte',
      'packages/ui-enterprise/src/components/VirtualCardGrid.svelte',
      'packages/ai-elements/src/components/edge/Temporary.svelte',
      'packages/ai-elements/vendor/streamdown/Elements/fallbacks/MermaidFallback.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length).toBeLessThanOrEqual(800);
      expect(src, `${relPath} must not retain static inline style="..."`).not.toMatch(
        STATIC_INLINE_STYLE_ATTR_RE,
      );
    }
  });
});
