/**
 * `svadmin-block-registry/v1` — 开放式 JSON 页面区块物料注册中心协议（CLI 文件系统桥接层）。
 *
 * 底层 JSON Schema、SHA-256 摘要算法、拓扑依赖图（`requires` DAG）与 Unified Diff 补丁引擎直接共享自
 * `@svadmin/core/block-registry`，确保 CLI（`@svadmin/create`）与浏览器端（`BlockGalleryShowcase`）100% 同构对齐。
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  BlockRegistryCategorySchema,
  BlockRegistryFileEntrySchema,
  BlockRegistryItemSchema,
  BlockRegistryManifestSchema,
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
  type ResolvedBlockDependencies,
} from '@svadmin/core/block-registry';
import {
  BLOCKS,
  MATERIAL_STATE_VERSION,
  materialStatePath,
  readMaterialState,
  sha256,
  type AddBlockPlan,
  type BlockMaterial,
  type BlockPlanEntry,
  type MaterialState,
} from './blocks';

export {
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  BlockRegistryCategorySchema,
  BlockRegistryFileEntrySchema,
  BlockRegistryItemSchema,
  BlockRegistryManifestSchema,
  MaterialStateSchema,
  buildUnifiedLineDiff,
  countUnifiedDiffChanges,
  diffRegistryBlockFiles,
  exportBlockRegistryJsonSchema,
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
  type ResolvedBlockDependencies,
};

export type FetchRemoteBlockRegistryOptions = Omit<FetchBlockRegistryOptions, 'allowRelativeUrl'>;

const OFFICIAL_BLOCK_ZH_METADATA: Readonly<
  Record<string, { readonly titleZh: string; readonly descriptionZh: string; readonly category?: BlockRegistryCategory }>
> = {
  dashboard: {
    titleZh: '运营总览工作台',
    descriptionZh: '指标卡引领的运营主看板，内置主次双栏响应式业务插槽。',
    category: 'dashboard',
  },
  monitor: {
    titleZh: '实时服务监控台',
    descriptionZh: '融合吞吐/错误率指标、主趋势图插槽与最近运维事件流的监控页。',
    category: 'dashboard',
  },
  settings: {
    titleZh: '系统偏好设置页',
    descriptionZh: '开箱即用的账户与工作区偏好配置面。',
    category: 'settings',
  },
  crud: {
    titleZh: '标准 CRUD 资源工作台',
    descriptionZh: 'Schema 驱动的筛选表单与分页批量操作 AutoTable 组合页。',
    category: 'list',
  },
  workflow: {
    titleZh: '审批流编排画布',
    descriptionZh: '面向审批节点、分支条件与通知策略的可视化流程设计页。',
    category: 'workflow',
  },
  'search-table': {
    titleZh: '查询筛选表格页',
    descriptionZh: '顶部多维筛选栏 + 新建入口 + 支持批量动作的资源数据表格。',
    category: 'list',
  },
  'record-detail': {
    titleZh: '记录详情与审计抽屉',
    descriptionZh: '只读记录详情展示面，附带顶部导航动作与审计日志抽屉。',
    category: 'detail',
  },
  'settings-section': {
    titleZh: '多分区安全与通知设置',
    descriptionZh: '包含外观、安全凭据与消息通知三栏页签的分区配置模板。',
    category: 'settings',
  },
  analysis: {
    titleZh: '高管经营分析看板',
    descriptionZh: '核心营收指标条搭配可导出柱状趋势图的分析工作台。',
    category: 'dashboard',
  },
  'card-list': {
    titleZh: '多列服务卡片目录',
    descriptionZh: '基于 CardListTemplate 与 ProList 的响应式三列服务卡片网格。',
    category: 'list',
  },
  'basic-list': {
    titleZh: '基础任务队列表',
    descriptionZh: '面向后台定时任务与审核队列的紧凑列表工作台。',
    category: 'list',
  },
  'search-list': {
    titleZh: '知识库检索列表',
    descriptionZh: '带实时搜索过滤栏与双列卡片视图的知识条目目录。',
    category: 'list',
  },
  'basic-form': {
    titleZh: '基础单列创建表单',
    descriptionZh: '基于 BasicFormTemplate 与 ProFormGroup 的项目元数据录入表单。',
    category: 'form',
  },
  'step-form': {
    titleZh: '分步向导配置表单',
    descriptionZh: '带步骤进度条与阶段切换钩子的分步引导表单。',
    category: 'form',
  },
  'group-form': {
    titleZh: '分组折叠与摘要联动表单',
    descriptionZh: '多区块折叠表单搭配右侧实时影响摘要描述列表。',
    category: 'form',
  },
  'advanced-form': {
    titleZh: '高级宽幅吸底工具栏表单',
    descriptionZh: '多分区集群资源编排表单，底部固定 FooterToolbar 提交栏。',
    category: 'form',
  },
  'basic-detail': {
    titleZh: '标准单据详情档案',
    descriptionZh: '基于 BasicDetailTemplate 与 ProDescriptions 的双列结构化详情页。',
    category: 'detail',
  },
  'advanced-detail': {
    titleZh: '多维发布流水线详情',
    descriptionZh: '组合核心指标条与版本构件描述矩阵的企业级详情页。',
    category: 'detail',
  },
  'user-info': {
    titleZh: '个人身份与团队中心',
    descriptionZh: '展示用户身份元数据、所属团队与项目动态的个人主页。',
    category: 'detail',
  },
  'user-settings': {
    titleZh: '个人安全与验证设置',
    descriptionZh: '个人资料、安全口令与二次验证渠道页签配置页。',
    category: 'settings',
  },
  result: {
    titleZh: '提交结果反馈页',
    descriptionZh: '标准流程提交成功确认与后续引导动作页。',
    category: 'detail',
  },
  exception: {
    titleZh: '异常状态兜底页 (403/404/500)',
    descriptionZh: '标准化权限拦截或资源缺失异常反馈页。',
    category: 'detail',
  },
};

export function exportBlockRegistryManifest(options: {
  readonly registryName?: string;
  readonly generatedAt?: string;
  readonly schemaUrl?: string;
  readonly materials?: readonly BlockMaterial[];
} = {}): BlockRegistryManifest {
  const materials = options.materials ?? BLOCKS;
  const blocks: BlockRegistryItem[] = materials.map((block) => {
    const fileMap = block.files(block.name);
    const files: BlockRegistryFileEntry[] = Object.entries(fileMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([relPath, content]) => ({
        path: relPath,
        content,
        sha256: sha256(content),
      }));
    const zhMeta = OFFICIAL_BLOCK_ZH_METADATA[block.name];
    const category = zhMeta?.category ?? inferBlockRegistryCategory({ name: block.name, requires: block.requires });
    return {\n      name: block.name,\n      version: block.version,\n      peerRange: block.peerRange,\n      requires: [...block.requires],\n      title: block.title,\n      ...(zhMeta?.titleZh ? { titleZh: zhMeta.titleZh } : {}),\n      description: block.description,\n      ...(zhMeta?.descriptionZh ? { descriptionZh: zhMeta.descriptionZh } : {}),\n      category,\n      registrationHint: block.registrationHint,\n      files,\n    };
  });

  return {
    $schema: options.schemaUrl ?? BLOCK_REGISTRY_SCHEMA_ID,
    $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
    name: options.registryName ?? 'svadmin-official-blocks',
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    blocks,
  };
}

import {
  extractBlockSourceMetadata,
  isNpmRegistrySpecifier,
  packFeatureAsRegistryItem,
  packFeatureAsRegistryManifest,
  parseNpmRegistrySpecifier,
  resolveNpmBlockRegistryPath,
  runPackBlockCli,
  type ExtractedBlockSourceMetadata,
  type PackFeatureBlockOptions,
  type PackFeatureManifestOptions,
  type ParsedNpmRegistrySpecifier,
} from './block-publisher';

export {
  extractBlockSourceMetadata,
  isNpmRegistrySpecifier,
  packFeatureAsRegistryItem,
  packFeatureAsRegistryManifest,
  parseNpmRegistrySpecifier,
  resolveNpmBlockRegistryPath,
  runPackBlockCli,
  type ExtractedBlockSourceMetadata,
  type PackFeatureBlockOptions,
  type PackFeatureManifestOptions,
  type ParsedNpmRegistrySpecifier,
};

export function loadBlockRegistryFromFile(
  registryFilePath: string,
  projectDirectory: string = process.cwd(),
): BlockRegistryManifest {
  const resolved = isNpmRegistrySpecifier(registryFilePath)
    ? resolveNpmBlockRegistryPath(registryFilePath, projectDirectory)
    : path.resolve(registryFilePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Block registry file not found: ${resolved}`);
  }
  return parseBlockRegistryManifest(fs.readFileSync(resolved, 'utf8'));
}

export async function fetchRemoteBlockRegistry(
  url: string,
  options: FetchRemoteBlockRegistryOptions = {},
): Promise<BlockRegistryManifest> {
  return fetchBlockRegistryManifest(url, {
    ...options,
    allowRelativeUrl: false,
  });
}

export function planAddRegistryBlock(
  projectDirectory: string,
  manifest: BlockRegistryManifest,
  blockName: string,
  options: { mode?: 'install' | 'upgrade' | 'remove' } = {},
): AddBlockPlan {
  if (!fs.existsSync(path.join(projectDirectory, 'package.json'))) {
    throw new Error(`Not a Node project: ${path.join(projectDirectory, 'package.json')} is missing`);
  }
  const block = manifest.blocks.find((item) => item.name === blockName);
  if (!block) {
    const available = manifest.blocks.map((item) => item.name).join(', ') || '(empty)';
    throw new Error(`Unknown block "${blockName}" in registry "${manifest.name}"; available: ${available}`);
  }

  const state = readMaterialState(projectDirectory);
  const installed = state.blocks[block.name];
  const mode = options.mode ?? (installed ? 'upgrade' : 'install');
  if (mode !== 'install' && installed === undefined) {
    throw new Error(`Block "${block.name}" is not installed in ${projectDirectory}`);
  }

  const nextState: MaterialState = {
    version: MATERIAL_STATE_VERSION,
    blocks: { ...state.blocks },
  };
  const entries: BlockPlanEntry[] = [];

  for (const fileSpec of block.files) {
    const relativePath = fileSpec.path;
    const content = fileSpec.content;
    const filePath = path.join(projectDirectory, relativePath);
    const exists = fs.existsSync(filePath);
    const currentHash = exists ? sha256(fs.readFileSync(filePath, 'utf8')) : undefined;
    const installedHash = installed?.files[relativePath];
    const contentHash = fileSpec.sha256;
    const base = { relativePath, filePath, content, exists, ...(installedHash ? { installedHash } : {}) };

    if (mode === 'remove') {
      if (!exists) entries.push({ ...base, action: 'skip' });
      else if (currentHash === installedHash) entries.push({ ...base, action: 'update' });
      else entries.push({ ...base, action: 'conflict' });
      continue;
    }

    if (!exists) entries.push({ ...base, action: 'create' });
    else if (currentHash === contentHash) entries.push({ ...base, action: 'skip' });
    else if (installedHash === undefined) entries.push({ ...base, action: 'conflict' });
    else if (currentHash === installedHash) entries.push({ ...base, action: 'update' });
    else entries.push({ ...base, action: 'conflict' });
  }

  const previousFiles = installed?.files ?? {};
  const removed = new Set(
    entries
      .filter((entry) => mode === 'remove' && (entry.action === 'update' || entry.action === 'skip'))
      .map((entry) => entry.relativePath),
  );
  const ownedFiles: Record<string, string> = {};
  for (const [file, hash] of Object.entries(previousFiles)) {
    if (!removed.has(file)) ownedFiles[file] = hash;
  }
  if (mode !== 'remove') {
    for (const entry of entries) {
      if (entry.action !== 'conflict') ownedFiles[entry.relativePath] = sha256(entry.content);
    }
  }
  const conflicted = entries.some((entry) => entry.action === 'conflict');
  const keepBlock = mode === 'remove'
    ? conflicted && installed !== undefined
    : Object.keys(ownedFiles).length > 0;
  const blocks = Object.fromEntries(Object.entries(nextState.blocks).filter(([name]) => name !== block.name));
  if (keepBlock) {
    blocks[block.name] = {
      version: conflicted && installed !== undefined ? installed.version : block.version,
      files: ownedFiles,
    };
  }
  nextState.blocks = blocks;

  return {
    projectDirectory,
    blockName: block.name,
    version: block.version,
    peerRange: block.peerRange,
    requires: block.requires,
    mode,
    entries,
    statePath: materialStatePath(projectDirectory),
    nextState,
    registrationHint: block.registrationHint,
  };
}

/**
 * 对比项目本地已安装/已修改的物料文件与注册表目标版本，输出结构化状态与 Unified Diff 补丁预览。
 */
export function diffInstalledRegistryBlock(
  projectDirectory: string,
  manifest: BlockRegistryManifest,
  blockName: string,
): readonly BlockFileDiff[] {
  const block = manifest.blocks.find((item) => item.name === blockName);
  if (!block) {
    const available = manifest.blocks.map((item) => item.name).join(', ') || '(empty)';
    throw new Error(`Unknown block "${blockName}" in registry "${manifest.name}"; available: ${available}`);
  }
  const state = readMaterialState(projectDirectory);
  const localFiles: Record<string, string> = {};
  for (const fileSpec of block.files) {
    const absPath = path.join(projectDirectory, fileSpec.path);
    if (fs.existsSync(absPath)) {
      localFiles[fileSpec.path] = fs.readFileSync(absPath, 'utf8');
    }
  }
  return diffRegistryBlockFiles({
    manifest,
    blockName,
    localFiles,
    materialState: state,
  });
}

export type InstalledBlockDriftStatus =
  | 'up-to-date'
  | 'outdated'
  | 'locally-modified'
  | 'missing-files'
  | 'unknown-block';

export interface InstalledBlockStatusReport {
  readonly blockName: string;
  readonly installedVersion: string;
  readonly availableVersion: string | null;
  readonly status: InstalledBlockDriftStatus;
  readonly modifiedFiles: readonly string[];
  readonly missingFiles: readonly string[];
  readonly missingDependencies: readonly string[];
}

/**
 * 批量审计项目 `svadmin.materials.json` 中已安装的所有物料区块：
 * 检测版本滞后（`outdated`）、本地手工改动漂移（`locally-modified`）、文件缺失（`missing-files`）
 * 以及 `package.json` 中缺失的 `requires` 依赖包，支撑 `svadmin block status` 全量演进治理。
 */
export function inspectInstalledBlocksStatus(
  projectDirectory: string,
  manifest: BlockRegistryManifest = exportBlockRegistryManifest(),
): readonly InstalledBlockStatusReport[] {
  const state = readMaterialState(projectDirectory);
  const pkgPath = path.join(projectDirectory, 'package.json');
  const declaredDeps = new Set<string>();
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      for (const k of Object.keys(pkg.dependencies ?? {})) declaredDeps.add(k);
      for (const k of Object.keys(pkg.devDependencies ?? {})) declaredDeps.add(k);
    } catch {
      // Ignore malformed package.json during read-only status inspection
    }
  }

  const reports: InstalledBlockStatusReport[] = [];
  for (const [blockName, installed] of Object.entries(state.blocks)) {
    const registryEntry = manifest.blocks.find((b) => b.name === blockName);
    if (!registryEntry) {
      reports.push({
        blockName,
        installedVersion: installed.version,
        availableVersion: null,
        status: 'unknown-block',
        modifiedFiles: [],
        missingFiles: [],
        missingDependencies: [],
      });
      continue;
    }

    const modifiedFiles: string[] = [];
    const missingFiles: string[] = [];
    for (const [relPath, installedHash] of Object.entries(installed.files)) {
      const absPath = path.join(projectDirectory, relPath);
      if (!fs.existsSync(absPath)) {
        missingFiles.push(relPath);
        continue;
      }
      const currentHash = sha256(fs.readFileSync(absPath, 'utf8'));
      if (currentHash !== installedHash) {
        modifiedFiles.push(relPath);
      }
    }

    const missingDependencies = fs.existsSync(pkgPath)
      ? registryEntry.requires.filter((dep) => !declaredDeps.has(dep))
      : [];

    const status: InstalledBlockDriftStatus =
      missingFiles.length > 0
        ? 'missing-files'
        : modifiedFiles.length > 0
          ? 'locally-modified'
          : installed.version !== registryEntry.version
            ? 'outdated'
            : 'up-to-date';

    reports.push({
      blockName,
      installedVersion: installed.version,
      availableVersion: registryEntry.version,
      status,
      modifiedFiles,
      missingFiles,
      missingDependencies,
    });
  }

  return reports;
}
