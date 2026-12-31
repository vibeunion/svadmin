import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;

const EDITOR_COMPONENTS = [
  'Editor.svelte',
  'Toolbar.svelte',
  'ToolbarButton.svelte',
  'ToolbarGroup.svelte',
  'ToolbarSelect.svelte',
  'BubbleMenu.svelte',
  'FloatingMenu.svelte',
  'ColorPicker.svelte',
  'ImageUpload.svelte',
  'TableMenu.svelte',
  'LinkPopover.svelte',
] as const;

describe('Horizon-38 Wave 1: @svadmin/editor & @svadmin/flow custom BEM CSS retirement + cross-package token closure', () => {
  it('retires ~420L of bespoke chrome & dead .svadmin-slash-menu* CSS from @svadmin/editor and enforces pure Tailwind CSS v4 on all 11 components', () => {
    const editorCss = readFileSync(
      resolve(REPO_ROOT, 'packages/editor/src/styles/editor.css'),
      'utf8',
    );
    expect(editorCss.split('\n').length).toBeLessThanOrEqual(400);
    expect(editorCss).toContain('@layer components');
    expect(editorCss).toContain('.svadmin-editor-content .tiptap');
    expect(editorCss).not.toContain('.svadmin-slash-menu');
    expect(editorCss).not.toContain('::-webkit-scrollbar');
    expect(editorCss).not.toContain('.svadmin-editor-toolbar {');
    expect(editorCss).not.toContain('.svadmin-toolbar-btn {');
    expect(editorCss).not.toContain('.svadmin-toolbar-select {');
    expect(editorCss).not.toContain('.svadmin-bubble-menu {');
    expect(editorCss).not.toContain('.svadmin-floating-menu {');
    expect(editorCss).not.toContain('.svadmin-color-picker {');
    expect(editorCss).not.toContain('.svadmin-link-popover {');
    expect(editorCss).not.toContain('.svadmin-editor-footer {');

    const editorTailwindPath = resolve(REPO_ROOT, 'packages/editor/src/tailwind.css');
    expect(existsSync(editorTailwindPath)).toBe(true);
    const editorTailwind = readFileSync(editorTailwindPath, 'utf8');
    expect(editorTailwind).toContain('@import "./styles/editor.css";');
    expect(editorTailwind).toContain('@source "./components";');

    for (const file of EDITOR_COMPONENTS) {
      const src = readFileSync(
        resolve(REPO_ROOT, 'packages/editor/src/components', file),
        'utf8',
      );
      expect(src.split('\n').length).toBeLessThanOrEqual(800);
      expect(src).not.toContain('<style');
      expect(src).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('retires bespoke .svadmin-flow-palette* BEM CSS from @svadmin/flow and wires @source coverage in example/src/app.css', () => {
    const flowCss = readFileSync(resolve(REPO_ROOT, 'packages/flow/src/flow.css'), 'utf8');
    expect(flowCss.split('\n').length).toBeLessThanOrEqual(80);
    expect(flowCss).toContain('@layer components');
    expect(flowCss).not.toContain('.svadmin-flow-canvas');
    expect(flowCss).not.toContain('.svadmin-flow-palette');
    const flowCanvasSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/flow/src/components/FlowCanvas.svelte'),
      'utf8',
    );
    expect(flowCanvasSrc).toContain('svadmin-flow-canvas');
    expect(flowCanvasSrc).toContain(
      '[--xy-background-color-default:var(--svadmin-flow-canvas-background,var(--background,Canvas))]',
    );

    const flowTailwindPath = resolve(REPO_ROOT, 'packages/flow/src/tailwind.css');
    expect(existsSync(flowTailwindPath)).toBe(true);
    const flowTailwind = readFileSync(flowTailwindPath, 'utf8');
    expect(flowTailwind).toContain('@import "./flow.css";');
    expect(flowTailwind).toContain('@source "./components";');

    const paletteSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/flow/src/components/FlowPalette.svelte'),
      'utf8',
    );
    expect(paletteSrc).not.toContain('<style');
    expect(paletteSrc).not.toMatch(RAW_PALETTE_RE);
    expect(paletteSrc).toContain('svadmin-flow-palette');
    expect(paletteSrc).toContain('grid gap-2');

    const exampleAppCss = readFileSync(resolve(REPO_ROOT, 'example/src/app.css'), 'utf8');
    expect(exampleAppCss).toContain('../../packages/editor/src/components');
    expect(exampleAppCss).toContain('../../packages/flow/src/components');
  });

  it('eliminates static inline radial-gradient style, bare --color-* tokens, and hardcoded ECharts font stacks across clean files', () => {
    const profileCard = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/profile/ProfileCard.svelte'),
      'utf8',
    );
    expect(profileCard).not.toContain('style=');
    expect(profileCard).toContain('bg-[radial-gradient(circle,currentColor_1px,transparent_1px)]');

    const approvalCard = readFileSync(
      resolve(REPO_ROOT, 'packages/ui-enterprise/src/components/ApprovalActionCard.svelte'),
      'utf8',
    );
    expect(approvalCard).not.toContain('--color-border');

    const rangeSlider = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/RangeSlider.svelte'),
      'utf8',
    );
    expect(rangeSlider).not.toContain('--color-bg-2');
    expect(rangeSlider).not.toContain('--color-tooltip-bg');

    const slider = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/Slider.svelte'),
      'utf8',
    );
    expect(slider).not.toContain('--color-bg-2');
    expect(slider).not.toContain('--color-tooltip-bg');

    const echartsTheme = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/echarts/svadmin-echarts-theme.ts'),
      'utf8',
    );
    expect(echartsTheme).toContain("'--font-sans'");
    expect(echartsTheme).not.toContain("'Inter, -apple-system");
  });
});
