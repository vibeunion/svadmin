import { describe, expect, test } from 'bun:test';
import {
  DESIGN_COMPONENT_CATALOG,
  createDesignSystemMCPTools,
  executeDesignSystemMCPTool,
  getDesignSystemMCPPrompts,
  renderCanonicalDesignMd,
  renderCanonicalLlmsSemanticMd,
  scanDesignSystemCompliance,
} from './design-system-mcp';

describe('design-system MCP & static compliance engine', () => {
  test('exposes all 8 offline design-system MCP tools and 2 prompts', () => {
    const tools = createDesignSystemMCPTools();
    expect(tools.map((t) => t.name)).toEqual([
      'svadmin_design_list',
      'svadmin_design_info',
      'svadmin_design_tokens',
      'svadmin_design_anatomy',
      'svadmin_design_md',
      'svadmin_design_semantic',
      'svadmin_design_demo',
      'svadmin_design_lint',
    ]);
    const prompts = getDesignSystemMCPPrompts();
    expect(prompts.map((p) => p.name)).toEqual(['svadmin-expert', 'svadmin-page-generator']);
  });

  test('indexes 300+ components across UI, Enterprise, Surface, and AI-Elements and inspects AST metadata', () => {
    expect(DESIGN_COMPONENT_CATALOG.length).toBeGreaterThanOrEqual(300);

    const listRes = executeDesignSystemMCPTool('svadmin_design_list', { category: 'data-table' });
    expect(listRes.isError).toBeUndefined();
    const parsed = JSON.parse(listRes.content[0]?.text ?? '{}') as { count: number; components: Array<{ name: string }> };
    expect(parsed.count).toBeGreaterThanOrEqual(10);
    expect(parsed.components.some((c) => c.name === 'AutoTable')).toBe(true);

    const infoRes = executeDesignSystemMCPTool('svadmin_design_info', { component: 'AutoTable' });
    expect(infoRes.isError).toBeUndefined();
    expect(infoRes.content[0]?.text ?? '').toContain('@svadmin/ui/tailwind.css');

    const qrInfo = executeDesignSystemMCPTool('svadmin_design_info', { component: 'QRCode' });
    expect(qrInfo.isError).toBeUndefined();
    expect(qrInfo.content[0]?.text ?? '').toContain('downloadable');

    const enterpriseInfo = executeDesignSystemMCPTool('svadmin_design_info', { component: 'ApprovalCenter' });
    expect(enterpriseInfo.isError).toBeUndefined();
    expect(enterpriseInfo.content[0]?.text ?? '').toContain('@svadmin/ui-enterprise');

    const unknownRes = executeDesignSystemMCPTool('svadmin_design_info', { component: 'NonExistentWidget' });
    expect(unknownRes.isError).toBe(true);
  });

  test('renders canonical design.md, llms-semantic.md, tokens, anatomy, and demo snippets', () => {
    expect(renderCanonicalDesignMd()).toContain('3-Tier Perceptual OKLCH Tokens');
    expect(renderCanonicalLlmsSemanticMd()).toContain('Svelte 5 Runes Only');

    const tokensRes = executeDesignSystemMCPTool('svadmin_design_tokens', { tier: 'map' });
    expect(tokensRes.content[0]?.text ?? '').toContain('OKLCH');

    const anatomyRes = executeDesignSystemMCPTool('svadmin_design_anatomy');
    expect(anatomyRes.content[0]?.text ?? '').toContain('actions-and-badges.css');

    const demoRes = executeDesignSystemMCPTool('svadmin_design_demo', { scenario: 'crud-table' });
    expect(demoRes.isError).toBeUndefined();
    expect(demoRes.content[0]?.text ?? '').toContain('<AutoTable');
  });

  test('flags Svelte 4 legacy syntax, arbitrary hex colors, unlabeled icon buttons, per-cell observers, and multi-CSS imports', () => {
    const report = scanDesignSystemCompliance([
      {
        path: 'src/features/orders/OrderRowCell.svelte',
        content: [
          '<script lang="ts">',
          '  export let item;',
          '  $: label = item.name;',
          '  const obs = new ResizeObserver(() => {});',
          '</script>',
          '<div class="bg-[#ff00aa]"><button on:click={() => {}}><TrashIcon /></button></div>',
        ].join('\n'),
      },
      {
        path: 'src/app.css',
        content: [
          '@import "@svadmin/ui/tailwind.css";',
          '@import "@svadmin/ui/styles/components.css";',
        ].join('\n'),
      },
    ]);
    expect(report.passed).toBe(false);
    const rules = new Set(report.violations.map((v) => v.rule));
    expect(rules.has('SVA001_SVELTE4_LEGACY_SYNTAX')).toBe(true);
    expect(rules.has('SVA002_HARDCODED_ARBITRARY_COLOR')).toBe(true);
    expect(rules.has('SVA003_ICON_BUTTON_MISSING_LABEL')).toBe(true);
    expect(rules.has('SVA004_PER_CELL_OBSERVER_TRAP')).toBe(true);
    expect(rules.has('SVA005_MULTI_ENTRY_LEGACY_CSS')).toBe(true);

    const validAppCss = scanDesignSystemCompliance([
      {
        path: 'example/src/app.css',
        content: [
          '@import "tailwindcss";',
          '@import "@svadmin/ui/tailwind.css";',
          '@import "@svadmin/ui-enterprise/tailwind.css";',
        ].join('\n'),
      },
    ]);
    expect(validAppCss.passed).toBe(true);
    expect(validAppCss.violations).toHaveLength(0);
  });
});
