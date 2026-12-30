import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postcss from 'postcss';

const read = (path: string) => readFileSync(resolve(import.meta.dir, '..', path), 'utf8');

function luminance(hex: string) {
  return [0.2126, 0.7152, 0.0722].reduce((total, weight, index) => {
    const offset = index * 2 + 1;
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    const linear = channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    return total + linear * weight;
  }, 0);
}

describe('cross-package design system', () => {
  it('keeps Lite palette aligned without introducing modern CSS dependencies', () => {
    const root = postcss.parse(read('packages/lite/src/lite.css'));
    const values: string[] = [];
    root.walkDecls((decl) => {
      values.push(decl.value);
      expect(decl.value).not.toMatch(/var\(|color-mix\(|oklch\(/);
    });
    for (const color of ['#165DFF', '#1D2129', '#F7F8FA', '#E5E6EB']) {
      expect(values.join(' ')).toContain(color);
    }
    expect(values.join(' ')).not.toMatch(/#4f46e5|#0f172a|#f8fafc/);
  });

  it('keeps Lite text links readable on both neutral canvases', () => {
    let linkColor = '';
    postcss.parse(read('packages/lite/src/lite.css')).walkRules('a', (rule) => {
      rule.walkDecls('color', (decl) => { linkColor = decl.value; });
    });
    expect(linkColor).toMatch(/^#[\da-f]{6}$/i);
    for (const background of ['#F7F8FA', '#F2F3F5', '#FFFFFF']) {
      expect((luminance(background) + 0.05) / (luminance(linkColor) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('accepts complete host colors in Editor instead of wrapping them in hsl()', () => {
    const css = read('packages/editor/src/styles/editor.css');
    const editorComponent = read('packages/editor/src/components/Editor.svelte');
    expect(css).toContain('@layer components');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/);
    expect(css).not.toContain('hsl(var(');
    expect(css).not.toContain('--editor-primary: var(--primary);');
    expect(css).not.toContain('--editor-border: var(--border);');
    expect(editorComponent).toContain('var(--editor-border,var(--border))');
    expect(read('packages/editor/src/components/ToolbarButton.svelte')).toContain(
      'var(--editor-primary,var(--primary))',
    );
    expect(editorComponent).toContain('motion-reduce:transition-none');
    expect(editorComponent).toContain('motion-reduce:[&_*]:transition-none');
    expect(editorComponent).toContain('motion-reduce:[&_*]:animate-none');
    expect(editorComponent).toContain('[&_.tiptap]:min-h-[180px]');
    expect(editorComponent).toContain('[&_.tiptap]:outline-none');
    expect(editorComponent).toContain('duration-200');
    expect(editorComponent).toContain('duration-150');
    expect(css).not.toContain('transition: all');
  });

  it('retains Flow overrides before host semantics and standalone fallbacks', () => {
    const css = read('packages/flow/src/flow.css');
    const flowComponent = read('packages/flow/src/components/FlowCanvas.svelte');
    expect(css).toContain('@layer components');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/);
    expect(flowComponent).toContain('var(--svadmin-flow-accent,var(--primary,Highlight))');
    expect(flowComponent).toContain('color-mix(in_oklab,CanvasText_14%,Canvas)');
    expect(flowComponent).toContain('var(--svadmin-flow-control-background,var(--card))');
    expect(flowComponent).toContain('var(--svadmin-flow-border,var(--border))');
    expect(css).not.toContain('text-align: start;');
    expect(flowComponent).toContain('text-start');
  });

  it('keeps AI interaction timing shared and reduced-motion controls stationary', () => {
    const entryCss = read('packages/ai-elements/src/ai.css');
    expect(entryCss).toContain('@import "./styles/ai-components.css";');
    const css = `${entryCss}\n${read('packages/ai-elements/src/styles/ai-components.css')}`;
    expect(css).toContain('@layer components');
    expect(read('packages/ai-elements/src/utilities.css')).toContain('--default-transition-duration: 150ms;');
    expect(read('packages/ai-elements/src/components/Response.svelte')).toContain(
      'motion-reduce:[&_.svadmin-ai__markdown]:!animate-none',
    );
    const migratedControls = [
      read('packages/ai-elements/src/components/reasoning/ReasoningTrigger.svelte'),
      read('packages/ai-elements/src/components/ExecutionPlanCard.svelte'),
      read('packages/ai-elements/src/components/ThinkBlock.svelte'),
    ].join('\n');
    expect(migratedControls).toContain('duration-150');
    expect(migratedControls).toContain('motion-reduce:transition-none');
    expect(migratedControls).toContain('motion-reduce:animate-none');
  });
});
