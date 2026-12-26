import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;
const RETIRED_APPROVAL_BEM_SUBCLASS_RE =
  /\bsvadmin-approval-(?:card|center)__[a-z0-9_-]+\b/u;

describe('Horizon-36 Lane 1: Enterprise .svadmin-approval-* BEM CSS Retirement (120L), @svadmin/ui --color-white Zeroing & Static Inline Style Migration', () => {
  it('retires all bespoke .svadmin-approval-card* and .svadmin-approval-center* custom CSS rules from enterprise-components.css while preserving root hooks', () => {
    const enterpriseCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui-enterprise/styles/enterprise-components.css'),
      'utf8',
    );
    expect(enterpriseCss.split('\n').length).toBeLessThanOrEqual(110);
    expect(enterpriseCss).toContain('@layer components');
    expect(enterpriseCss).not.toMatch(HEX_OR_RGB_RE);
    expect(enterpriseCss).not.toContain('svadmin-approval-card');
    expect(enterpriseCss).not.toContain('svadmin-approval-center');
    expect(enterpriseCss).not.toContain('.svadmin-gantt');
    expect(enterpriseCss).not.toContain('.svadmin-kanban');
    expect(enterpriseCss).toContain('PrintableReportLayout');
    for (const [relPath, hook] of [
      ['packages/ui-enterprise/src/components/GanttChart.svelte', 'svadmin-gantt'],
      ['packages/ui-enterprise/src/components/KanbanBoard.svelte', 'svadmin-kanban'],
    ] as const) {
      expect(readFileSync(resolve(REPO_ROOT, relPath), 'utf8')).toContain(hook);
    }

    for (const relPath of [
      'packages/ui-enterprise/src/components/ApprovalActionCard.svelte',
      'packages/ui-enterprise/src/components/ApprovalCenter.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length, `${relPath} must stay <= 800L`).toBeLessThanOrEqual(800);
      expect(src).not.toContain('<style');
      expect(src).not.toMatch(HEX_OR_RGB_RE);
      expect(src, `${relPath} must not use retired BEM child classes`).not.toMatch(
        RETIRED_APPROVAL_BEM_SUBCLASS_RE,
      );
    }
  });

  it('eliminates all bare --color-white references across all 7 migrated @svadmin/ui components and token specs', () => {
    for (const relPath of [
      'packages/ui/src/component-tokens.ts',
      'packages/ui/src/components/Carousel.svelte',
      'packages/ui/src/components/Image.svelte',
      'packages/ui/src/components/ImagePreview.svelte',
      'packages/ui/src/components/QRCode.svelte',
      'packages/ui/src/components/RangeSlider.svelte',
      'packages/ui/src/components/Slider.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length, `${relPath} must stay <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${relPath} must not reference bare --color-white`).not.toContain(
        '--color-white',
      );
    }
  });

  it('migrates static inline style attributes in example workspaces and vendor/streamdown components to Tailwind CSS v4 utilities', () => {
    for (const relPath of [
      'example/src/features/domain/DomainWorkspacePage.svelte',
      'example/src/features/planning/TodoWorkspacePage.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length).toBeLessThanOrEqual(800);
      expect(src).not.toContain('style="grid-template-columns:');
      expect(src).toContain('grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))]');
    }

    for (const relPath of [
      'packages/ai-elements/vendor/streamdown/Block.svelte',
      'packages/ai-elements/vendor/streamdown/Elements/Code.svelte',
      'packages/ai-elements/vendor/streamdown/Elements/Mermaid.svelte',
      'packages/ai-elements/vendor/streamdown/Elements/fallbacks/CodeFallback.svelte',
      'packages/ai-elements/vendor/streamdown/Elements/MermaidDownload.svelte',
      'packages/ai-elements/vendor/streamdown/Elements/TableDownload.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, relPath), 'utf8');
      expect(src.split('\n').length).toBeLessThanOrEqual(800);
      expect(src).not.toContain('style="display: contents;"');
      expect(src).not.toContain('style="height: fit-content; width: 100%;"');
      expect(src).not.toContain('padding: 1rem 1rem; margin: 0.2rem 0;');
    }
  });
});
