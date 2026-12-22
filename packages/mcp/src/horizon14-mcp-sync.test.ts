import { describe, expect, test } from 'bun:test';
import {
  DESIGN_COMPONENT_CATALOG,
  executeDesignSystemMCPTool,
  getDesignSystemMCPPrompts,
  renderCanonicalLlmsSemanticMd,
} from './design-system-mcp';
import { handleStandaloneDesignSystemJsonRpc } from './design-system-stdio';

const REQUIRED_HORIZON_COMPONENTS = [
  'Trigger',
  'ImageCropModal',
  'FileUpload',
  'TagsInput',
  'RichSelect',
  'TreeSelect',
  'NumberInput',
  'ModalForm',
  'DrawerForm',
  'FormEditableTableField',
  'TableSavedViewsBar',
  'TableDualSummaryFooter',
  'DescriptionList',
  'EditableTable',
  'Watermark',
  'Tour',
  'convertExternalDsmThemeToConfig',
  'SemanticSlotContract',
  'SurfaceRootProgram',
  'OpenUIEach',
  'OpenUIValidationAst',
  'OpenUISurfaceElement',
  'OpenUIStatefulCallbacks',
  'OpenUIEmailCompiler',
  'A2UIBridge',
  'OpenUIQualityTelemetry',
  'Bubble',
  'BubbleSystem',
  'BubbleDivider',
  'ConversationBranchTree',
  'StreamingMathTables',
  'Sources',
  'ArtifactWorkspace',
  'VendorChatStream',
  'InferenceMetricsBar',
  'resolveProgressiveDataPalette',
] as const;

function searchCatalog(query: string): {
  count: number;
  components: Array<{ name: string; summary: string; keyProps: string[]; category: string }>;
} {
  const res = executeDesignSystemMCPTool('svadmin_design_list', { query });
  expect(res.isError).toBeUndefined();
  return JSON.parse(res.content[0]?.text ?? '{}');
}

describe('Horizon-13/14 MCP catalog synchronization (h14-10)', () => {
  test('registers all Horizon-13/14 UI, Surface, AI, and Charts lookup entries', () => {
    const names = new Set(DESIGN_COMPONENT_CATALOG.map((c) => c.name));
    for (const name of REQUIRED_HORIZON_COMPONENTS) {
      expect(names.has(name)).toBe(true);
    }
  });

  test('searches new UI component capabilities across props and summaries', () => {
    expect(searchCatalog('alignPoint').components.some((c) => c.name === 'Trigger')).toBe(true);
    expect(searchCatalog('nested popup guard').components.some((c) => c.name === 'Trigger')).toBe(true);
    expect(searchCatalog('ImageCropModal').components.some((c) => c.name === 'ImageCropModal')).toBe(true);
    expect(searchCatalog('crop').components.some((c) => c.name === 'FileUpload')).toBe(true);
    expect(searchCatalog('editableTags').components.some((c) => c.name === 'TagsInput')).toBe(true);
    expect(searchCatalog('draggableTags').components.some((c) => c.name === 'TagsInput')).toBe(true);
    expect(searchCatalog('fallbackLabels').components.some((c) => c.name === 'RichSelect')).toBe(true);
    expect(searchCatalog('resolveMissingLabels').components.some((c) => c.name === 'TreeSelect')).toBe(true);
    expect(searchCatalog('mode="embed"').components.some((c) => c.name === 'NumberInput')).toBe(true);
    expect(searchCatalog('tableActionRef').components.some((c) => c.name === 'DrawerForm')).toBe(true);
    expect(searchCatalog('editable-table').components.some((c) => c.name === 'FormEditableTableField')).toBe(true);
    expect(searchCatalog('TableSavedViewsBar').components.some((c) => c.name === 'TableSavedViewsBar')).toBe(true);
    expect(searchCatalog('serverSummaryRow').components.some((c) => c.name === 'TableDualSummaryFooter')).toBe(true);
    expect(searchCatalog('matrix paste').components.some((c) => c.name === 'EditableTable')).toBe(true);
    expect(searchCatalog('beforeStepChange').components.some((c) => c.name === 'Tour')).toBe(true);
    expect(searchCatalog('tamperProof').components.some((c) => c.name === 'Watermark')).toBe(true);
    expect(searchCatalog('convertExternalDsmThemeToConfig').components.some((c) => c.name === 'convertExternalDsmThemeToConfig')).toBe(true);
    expect(searchCatalog('77/77').components.some((c) => c.name === 'SemanticSlotContract')).toBe(true);
  });

  test('exposes OpenUI grammar/capability guides and AI workbench docs via lookup and search', () => {
    expect(searchCatalog('@Each').components.some((c) => c.name === 'OpenUIEach')).toBe(true);
    expect(searchCatalog('root = Widget').components.some((c) => c.name === 'SurfaceRootProgram')).toBe(true);
    expect(searchCatalog('zero-eval').components.some((c) => c.name === 'OpenUIValidationAst')).toBe(true);
    expect(searchCatalog('9 declarative form validation rules').components.some((c) => c.name === 'OpenUIValidationAst')).toBe(true);
    expect(searchCatalog('svadmin-openui-surface').components.some((c) => c.name === 'OpenUISurfaceElement')).toBe(true);
    expect(searchCatalog('registerOpenUISurfaceCustomElement').components.some((c) => c.name === 'OpenUISurfaceElement')).toBe(true);
    expect(searchCatalog('in_place').components.some((c) => c.name === 'OpenUIStatefulCallbacks')).toBe(true);
    expect(searchCatalog('DingTalk').components.some((c) => c.name === 'OpenUIStatefulCallbacks')).toBe(true);
    expect(searchCatalog('Email HTML').components.some((c) => c.name === 'OpenUIEmailCompiler')).toBe(true);
    expect(searchCatalog('A2UI v1.0').components.some((c) => c.name === 'A2UIBridge')).toBe(true);
    expect(searchCatalog('createOpenUIQualityTelemetry').components.some((c) => c.name === 'OpenUIQualityTelemetry')).toBe(true);

    expect(searchCatalog('editable').components.some((c) => c.name === 'Bubble')).toBe(true);
    expect(searchCatalog('createConversationBranchTree').components.some((c) => c.name === 'ConversationBranchTree')).toBe(true);
    expect(searchCatalog('stabilizeStreamingMathAndTables').components.some((c) => c.name === 'StreamingMathTables')).toBe(true);
    expect(searchCatalog('activeKey').components.some((c) => c.name === 'Sources')).toBe(true);
    expect(searchCatalog('ArtifactWorkspace').components.some((c) => c.name === 'ArtifactWorkspace')).toBe(true);
    expect(searchCatalog('adaptVendorChatStream').components.some((c) => c.name === 'VendorChatStream')).toBe(true);
    expect(searchCatalog('InferenceMetricsBar').components.some((c) => c.name === 'InferenceMetricsBar')).toBe(true);
    expect(searchCatalog('resolveProgressiveDataPalette').components.some((c) => c.name === 'resolveProgressiveDataPalette')).toBe(true);
    expect(searchCatalog('--color-data-1..20').components.some((c) => c.name === 'resolveProgressiveDataPalette')).toBe(true);
  });

  test('returns detailed specs via svadmin_design_info and new demo recipes', () => {
    const trigger = executeDesignSystemMCPTool('svadmin_design_info', { component: 'Trigger' });
    expect(trigger.content[0]?.text ?? '').toContain('alignPoint');
    expect(trigger.content[0]?.text ?? '').toContain('nestedPopupGuard');

    const surface = executeDesignSystemMCPTool('svadmin_design_info', { component: 'OpenUIEach' });
    expect(surface.content[0]?.text ?? '').toContain('@Each(rows');

    const ai = executeDesignSystemMCPTool('svadmin_design_info', { component: 'ArtifactWorkspace' });
    expect(ai.content[0]?.text ?? '').toContain('rollback');

    const eachDemo = executeDesignSystemMCPTool('svadmin_design_demo', { scenario: 'openui-each' });
    expect(eachDemo.isError).toBeUndefined();
    expect(eachDemo.content[0]?.text ?? '').toContain('@Each(rows');

    const aiDemo = executeDesignSystemMCPTool('svadmin_design_demo', { scenario: 'ai-artifact' });
    expect(aiDemo.isError).toBeUndefined();
    expect(aiDemo.content[0]?.text ?? '').toContain('ArtifactWorkspace');
  });

  test('surfaces Horizon guidance in canonical semantic blueprint and MCP prompt responses', () => {
    const semantic = renderCanonicalLlmsSemanticMd();
    expect(semantic).toContain('Horizon-13/14 Component Capabilities');
    expect(semantic).toContain('OpenUI 1.0/1.1 Grammar');
    expect(semantic).toContain('ArtifactWorkspace');
    expect(semantic).toContain('adaptVendorChatStream');

    const prompts = getDesignSystemMCPPrompts();
    expect(prompts.some((p) => p.name === 'svadmin-expert')).toBe(true);
    const rpc = handleStandaloneDesignSystemJsonRpc({
      jsonrpc: '2.0',
      id: 1,
      method: 'prompts/get',
      params: { name: 'svadmin-expert', arguments: { task: 'Build Horizon-14 dashboard' } },
    }) as { result?: { messages?: Array<{ content?: { text?: string } }> } };
    const promptText = rpc.result?.messages?.[0]?.content?.text ?? '';
    expect(promptText).toContain('@Each');
    expect(promptText).toContain('A2UI');
    expect(promptText).toContain('resolveProgressiveDataPalette');
  });
});
