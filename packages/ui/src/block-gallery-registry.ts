/**
 * `@svadmin/ui/block-gallery/registry` — `BlockGalleryShowcase` 与 `@svadmin/create` 共享的
 * `svadmin-block-registry/v1` JSON Schema、静态清单归一化、内置默认注册表与五态 `--diff` 场景仿真器。
 */
import {
  BLOCK_REGISTRY_JSON_SCHEMA_DIALECT,
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  BlockRegistryCategorySchema,
  BlockRegistryFileEntrySchema,
  BlockRegistryItemSchema,
  BlockRegistryManifestSchema,
  InstalledMaterialEntrySchema,
  MATERIAL_STATE_SCHEMA_VERSION,
  MaterialStateSchema,
  buildUnifiedLineDiff,
  countUnifiedDiffChanges,
  diffRegistryBlockFiles,
  exportBlockRegistryJsonSchema,
  fetchBlockRegistryManifest,
  inferBlockRegistryCategory,
  isRemoteRegistryUrl,
  normalizeExpectedSha256Hex,
  normalizeSafeRegistryPath,
  parseBlockRegistryManifest,
  resolveBlockInstallOrder,
  sha256Hex,
  type BlockDiffStatus,
  type BlockFileDiff,
  type BlockRegistryCategory,
  type BlockRegistryFileEntry,
  type BlockRegistryItem,
  type BlockRegistryManifest,
  type FetchBlockRegistryOptions,
  type InstalledMaterialSnapshot,
  type MaterialStateSnapshot,
  type ResolvedBlockDependencies,
} from '@svadmin/core/block-registry';

export {
  BLOCK_REGISTRY_JSON_SCHEMA_DIALECT,
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  BlockRegistryCategorySchema,
  BlockRegistryFileEntrySchema,
  BlockRegistryItemSchema,
  BlockRegistryManifestSchema,
  InstalledMaterialEntrySchema,
  MATERIAL_STATE_SCHEMA_VERSION,
  MaterialStateSchema,
  buildUnifiedLineDiff,
  countUnifiedDiffChanges,
  diffRegistryBlockFiles,
  exportBlockRegistryJsonSchema,
  fetchBlockRegistryManifest,
  inferBlockRegistryCategory,
  isRemoteRegistryUrl,
  normalizeExpectedSha256Hex,
  normalizeSafeRegistryPath,
  parseBlockRegistryManifest,
  resolveBlockInstallOrder,
  sha256Hex,
  type BlockDiffStatus,
  type BlockFileDiff,
  type BlockRegistryCategory,
  type BlockRegistryFileEntry,
  type BlockRegistryItem,
  type BlockRegistryManifest,
  type FetchBlockRegistryOptions,
  type InstalledMaterialSnapshot,
  type MaterialStateSnapshot,
  type ResolvedBlockDependencies,
};

/** 兼容早期轻量卡片传入结构的区块摘要接口。 */
export interface BlockGalleryItem {
  readonly name: string;
  readonly title: string;
  readonly titleZh: string;
  readonly category: BlockRegistryCategory;
  readonly summary: string;
  readonly summaryZh: string;
  readonly version?: string;
  readonly peerRange?: string;
  readonly requires?: readonly string[];
  readonly files?: readonly { readonly path: string; readonly content: string }[];
}

export const DEFAULT_SVADMIN_BLOCKS: readonly BlockGalleryItem[] = [
  {
    name: 'basic-list',
    title: 'Standard CRUD Resource Table',
    titleZh: '标准 CRUD 业务列表工作台',
    category: 'list',
    summary: 'AutoTable with pinned columns, query filter bar, batch actions, and saved views.',
    summaryZh: '内置固定列、筛选栏、批量操作与视图持久化的企业级表格区块。',
    requires: ['@svadmin/ui'],
    files: [
      {
        path: 'src/features/basic-list/BasicListBlock.svelte',
        content: `<script lang="ts">
  import { AutoTable, PageContainer } from '@svadmin/ui';
  export let resourceName = 'orders';
</script>

<PageContainer title="Resource List Workspace">
  <AutoTable {resourceName} selectable columnVirtualization />
</PageContainer>
`,
      },
    ],
  },
  {
    name: 'step-form',
    title: 'Multi-Step Wizard Form',
    titleZh: '分步向导审批表单',
    category: 'form',
    summary: 'StepsForm with schema validation, async field dependencies, and draft recovery.',
    summaryZh: '集成 Schema 联动校验、异步依赖加载与草稿恢复的分步表单。',
    requires: ['basic-list', '@svadmin/ui/pro'],
    files: [
      {
        path: 'src/features/step-form/StepFormBlock.svelte',
        content: `<script lang="ts">
  import { StepsForm, StepForm } from '@svadmin/ui/pro';
  let current = $state(0);
</script>

<StepsForm bind:current>
  <StepForm title="Metadata" />
  <StepForm title="Approval Rules" />
</StepsForm>
`,
      },
    ],
  },
  {
    name: 'analysis-dashboard',
    title: 'Executive KPI & Chart Bento',
    titleZh: '高管指标与多引擎图表看板',
    category: 'dashboard',
    summary: 'StatisticCardGroup + DualAxes/Funnel charts with CSV/SVG export.',
    summaryZh: '组合统计指标卡组与双轴/漏斗图，支持一键导出 SVG/CSV。',
    requires: ['@svadmin/ui/pro', '@svadmin/charts'],
    files: [
      {
        path: 'src/features/analysis-dashboard/AnalysisDashboardBlock.svelte',
        content: `<script lang="ts">
  import { StatisticCardGroup } from '@svadmin/ui/pro';
  const metrics = [
    { title: 'Monthly Revenue', value: '$128,400', trend: 'up' as const },
    { title: 'SLA Compliance', value: '99.95%', trend: 'neutral' as const },
  ];
</script>

<StatisticCardGroup items={metrics} columns={2} />
`,
      },
    ],
  },
  {
    name: 'advanced-profile',
    title: '360° Entity Detail & Audit Timeline',
    titleZh: '360° 实体详情与审计时间轴',
    category: 'detail',
    summary: 'Responsive ProDescriptions with inline writeback and chronological audit feed.',
    summaryZh: '响应式多断点详情列表、内联编辑回写与审计时间轴联动页面。',
    requires: ['@svadmin/ui/pro'],
    files: [
      {
        path: 'src/features/advanced-profile/AdvancedProfileBlock.svelte',
        content: `<script lang="ts">
  import { ProDescriptions } from '@svadmin/ui/pro';
  const record = { id: 'ENT-2048', owner: 'Platform Ops', tier: 'Enterprise' };
</script>

<ProDescriptions title="Entity Profile" dataSource={record} columns={2} />
`,
      },
    ],
  },
  {
    name: 'generative-copilot',
    title: 'Generative Surface & HITL Copilot',
    titleZh: '生成式 Surface 画布与人机协同助手',
    category: 'ai',
    summary: 'Streaming surface-dsl canvas, / slash commands, @ mentions, and Edit-before-Approve.',
    summaryZh: '支持流式 surface-dsl 画布、斜杠指令、@实体引用与审批前改参的 AI 工作台。',
    requires: ['analysis-dashboard', '@svadmin/ai-elements', '@svadmin/surface'],
    files: [
      {
        path: 'src/features/generative-copilot/GenerativeCopilotBlock.svelte',
        content: `<script lang="ts">
  import { ChatDialog } from '@svadmin/ai-elements';
  let open = $state(true);
</script>

<ChatDialog {open} title="Operations Copilot" />
`,
      },
    ],
  },
];

function pascalCaseName(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/** 将轻量 `BlockGalleryItem[]` 升级为通过 TypeBox JSON Schema 与 SHA-256 校验的标准 `svadmin-block-registry/v1` 清单。 */
export function convertLegacyBlocksToManifest(
  items: readonly BlockGalleryItem[],
  registryName = 'svadmin-builtin-gallery',
): BlockRegistryManifest {
  const blocks: BlockRegistryItem[] = items.map((item) => {
    const rawFiles =
      item.files && item.files.length > 0
        ? item.files
        : [
            {
              path: `src/features/${item.name}/${pascalCaseName(item.name)}Block.svelte`,
              content: `<script lang="ts">\n  // ${item.title}\n</script>\n\n<section data-block="${item.name}">${item.title}</section>\n`,
            },
          ];
    const files: BlockRegistryFileEntry[] = rawFiles.map((f) => ({
      path: f.path,
      content: f.content,
      sha256: sha256Hex(f.content),
    }));
    return {
      name: item.name,
      version: item.version ?? '1.0.0',
      peerRange: item.peerRange ?? '^0.149.0',
      requires: item.requires ? [...item.requires] : ['@svadmin/ui'],
      title: item.title,
      titleZh: item.titleZh,
      description: item.summary,
      descriptionZh: item.summaryZh,
      category: item.category,
      registrationHint: `Import ${rawFiles[0]?.path ?? item.name} and mount it inside your feature route.`,
      files,
    };
  });

  return parseBlockRegistryManifest({
    $schema: BLOCK_REGISTRY_SCHEMA_ID,
    $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
    name: registryName,
    generatedAt: '2026-12-19T00:00:00.000Z',
    blocks,
  });
}

export const DEFAULT_SVADMIN_REGISTRY_MANIFEST: BlockRegistryManifest =
  convertLegacyBlocksToManifest(DEFAULT_SVADMIN_BLOCKS);

export type BlockDiffScenarioPreset =
  | 'not-installed'
  | 'clean-installed'
  | 'locally-modified'
  | 'registry-updated'
  | 'diverged';

/**
 * 为任意注册表区块生成与 `@svadmin/create add block --diff` 五种状态完全对应的内存级本地快照与 `svadmin.materials.json` 状态，
 * 便于开发者在浏览器端直接预览和交互编辑冲突保护行为。
 */
export function buildSimulatedDiffScenario(
  block: BlockRegistryItem,
  scenario: BlockDiffScenarioPreset,
): {
  readonly localFiles: Record<string, string>;
  readonly materialState: MaterialStateSnapshot;
} {
  if (scenario === 'not-installed') {
    return {
      localFiles: {},
      materialState: { version: MATERIAL_STATE_SCHEMA_VERSION, blocks: {} },
    };
  }

  const localFiles: Record<string, string> = {};
  const installedHashes: Record<string, string> = {};

  for (const file of block.files) {
    if (scenario === 'clean-installed') {
      localFiles[file.path] = file.content;
      installedHashes[file.path] = file.sha256;
    } else if (scenario === 'locally-modified') {
      const localEdited = `${file.content.trimEnd()}\n<!-- Local custom business extension (protected from overwrite) -->\n`;
      localFiles[file.path] = localEdited;
      installedHashes[file.path] = file.sha256;
    } else if (scenario === 'registry-updated') {
      const olderInstalled = file.content.replace(
        /<script lang="ts">/,
        '<script lang="ts">\n  // Installed from previous registry snapshot v0.9.0',
      );
      const olderContent =
        olderInstalled === file.content ? `<!-- Legacy snapshot v0.9.0 -->\n${file.content}` : olderInstalled;
      const olderSha = sha256Hex(olderContent);
      localFiles[file.path] = olderContent;
      installedHashes[file.path] = olderSha;
    } else {
      const baseInstalled = `<!-- Installed base v0.9.0 -->\n${file.content}`;
      const divergedLocal = `${baseInstalled.trimEnd()}\n<!-- Local team customization on top of v0.9.0 -->\n`;
      localFiles[file.path] = divergedLocal;
      installedHashes[file.path] = sha256Hex(baseInstalled);
    }
  }

  return {
    localFiles,
    materialState: {
      version: MATERIAL_STATE_SCHEMA_VERSION,
      blocks: {
        [block.name]: {
          version: scenario === 'registry-updated' || scenario === 'diverged' ? '0.9.0' : block.version,
          files: installedHashes,
        },
      },
    },
  };
}
