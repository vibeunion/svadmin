<script lang="ts" module>
  import {
    DEFAULT_SVADMIN_BLOCKS as _DEFAULT_SVADMIN_BLOCKS,
    DEFAULT_SVADMIN_REGISTRY_MANIFEST as _DEFAULT_SVADMIN_REGISTRY_MANIFEST,
    type BlockGalleryItem as _BlockGalleryItem,
    type BlockRegistryManifest,
    type MaterialStateSnapshot,
  } from '../block-gallery-registry.js';

  export type BlockGalleryItem = _BlockGalleryItem;
  export const DEFAULT_SVADMIN_BLOCKS = _DEFAULT_SVADMIN_BLOCKS;
  export const DEFAULT_SVADMIN_REGISTRY_MANIFEST = _DEFAULT_SVADMIN_REGISTRY_MANIFEST;

  export type BlockGalleryStageTab = 'preview' | 'files' | 'diff';

  export interface BlockGalleryInstalledDetail {
    readonly blockName: string;
    readonly installedOrder: readonly string[];
    readonly writtenFiles: readonly string[];
  }

  export interface BlockGalleryShowcaseProps {
    /** 直接传入 `svadmin-block-registry/v1` 静态 JSON 对象或原始 JSON 字符串。 */
    readonly manifest?: BlockRegistryManifest | string;
    /** 远程 HTTPS URL 或站点静态 JSON 相对路径（例如 `/registry/blocks.v1.json`）。 */
    readonly registryUrl?: string;
    /** 可选整包清单 SHA-256 十六进制或 SRI `sha256-<base64>` 完整性锁。 */
    readonly registrySha256?: string;
    /** 自定义 `fetch` 实现（用于 SSR 预注水、鉴权私有源或测试沙箱）。 */
    readonly fetchImpl?: typeof fetch;
    /** 宿主工作区当前文件内容映射，传入后直接驱动实时 `--diff` 计算。 */
    readonly localFiles?: Readonly<Record<string, string>>;
    /** 宿主 `svadmin.materials.json` 安装快照，用于三路合并冲突识别。 */
    readonly materialState?: MaterialStateSnapshot;
    /** 本地开发期 Vite 插件桥端点（默认在 DEV 模式探测 `/__svadmin/blocks`；传 `false` 可显式关闭）。 */
    readonly devBridgeEndpoint?: string | false;
    /** 初始激活舞台页签：`preview` | `files` | `diff`。 */
    readonly defaultStageTab?: BlockGalleryStageTab;
    /** 兼容早期轻量数组输入；未提供 `manifest` 与 `registryUrl` 时使用。 */
    readonly blocks?: readonly BlockGalleryItem[];
    readonly locale?: 'en' | 'zh';
    readonly onManifestLoad?: (manifest: BlockRegistryManifest) => void;
    readonly onBlockInstalled?: (detail: BlockGalleryInstalledDetail) => void;
  }
</script>

<script lang="ts">
  import { DEV } from 'esm-env';
  import { untrack } from 'svelte';
  import {
    BLOCK_REGISTRY_SCHEMA_VERSION,
    convertLegacyBlocksToManifest,
    fetchBlockRegistryManifest,
    inferBlockRegistryCategory,
    parseBlockRegistryManifest,
    resolveBlockInstallOrder,
    type BlockRegistryCategory,
  } from '../block-gallery-registry.js';
  import BlockGalleryDiffPanel from './BlockGalleryDiffPanel.svelte';
  import BlockGalleryJsonDrawer from './BlockGalleryJsonDrawer.svelte';

  let {
    manifest,
    registryUrl,
    registrySha256,
    fetchImpl,
    localFiles,
    materialState,
    devBridgeEndpoint,
    defaultStageTab = 'preview',
    blocks,
    locale = 'zh',
    onManifestLoad,
    onBlockInstalled,
  }: BlockGalleryShowcaseProps = $props();

  const isZh = $derived(locale === 'zh');
  const effectiveFetch = $derived(fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined));
  const resolvedBridgeEndpoint = $derived.by((): string | null => {
    if (devBridgeEndpoint === false) return null;
    if (typeof devBridgeEndpoint === 'string' && devBridgeEndpoint.trim()) {
      return devBridgeEndpoint.trim().replace(/\/+$/u, '');
    }
    return DEV ? '/__svadmin/blocks' : null;
  });

  let fetchedManifest = $state<BlockRegistryManifest | null>(null);
  let customPastedManifest = $state<BlockRegistryManifest | null>(null);
  let loadingRegistry = $state(false);
  let registryError = $state<string | null>(null);
  let showJsonDrawer = $state(false);

  let bridgeConnected = $state(false);
  let bridgeToken = $state<string | null>(null);
  let bridgeLocalFiles = $state<Readonly<Record<string, string>> | undefined>(undefined);
  let bridgeMaterialState = $state<MaterialStateSnapshot | undefined>(undefined);
  let installingBlock = $state<string | null>(null);
  let installedNotice = $state<string | null>(null);

  let activeCategory = $state<'all' | BlockRegistryCategory>('all');
  let searchQuery = $state('');
  let viewport = $state<'desktop' | 'tablet' | 'mobile'>('desktop');
  let stageTab = $state<BlockGalleryStageTab>(untrack(() => defaultStageTab));
  let selectedBlockName = $state<string>('');
  let selectedFilePath = $state<string>('');
  let copiedKey = $state<string | null>(null);

  async function loadFromUrl(targetUrl: string): Promise<void> {
    loadingRegistry = true;
    registryError = null;
    try {
      const loaded = await fetchBlockRegistryManifest(targetUrl, {
        allowRelativeUrl: true,
        ...(registrySha256 !== undefined ? { expectedSha256: registrySha256 } : {}),
        ...(fetchImpl !== undefined ? { fetchImpl } : {}),
      });
      fetchedManifest = loaded;
      onManifestLoad?.(loaded);
    } catch (err) {
      registryError = err instanceof Error ? err.message : String(err);
    } finally {
      loadingRegistry = false;
    }
  }

  $effect(() => {
    const url = registryUrl?.trim();
    if (!url) {
      fetchedManifest = null;
      return;
    }
    void untrack(() => loadFromUrl(url));
  });

  const resolvedPropManifest = $derived.by((): {
    readonly data: BlockRegistryManifest;
    readonly parseError: string | null;
  } => {
    if (manifest !== undefined) {
      try {
        return { data: parseBlockRegistryManifest(manifest), parseError: null };
      } catch (err) {
        return {
          data: DEFAULT_SVADMIN_REGISTRY_MANIFEST,
          parseError: err instanceof Error ? err.message : String(err),
        };
      }
    }
    if (blocks !== undefined) {
      return { data: convertLegacyBlocksToManifest(blocks), parseError: null };
    }
    return { data: DEFAULT_SVADMIN_REGISTRY_MANIFEST, parseError: null };
  });

  const activeManifest = $derived(
    customPastedManifest ?? fetchedManifest ?? resolvedPropManifest.data,
  );
  const effectiveError = $derived(registryError ?? resolvedPropManifest.parseError);
  const effectiveLocalFiles = $derived(localFiles ?? bridgeLocalFiles);
  const effectiveMaterialState = $derived(materialState ?? bridgeMaterialState);

  async function probeDevBridge(endpoint: string, pathsList: readonly string[]): Promise<void> {
    if (!effectiveFetch) return;
    try {
      const query = pathsList.length > 0 ? `?paths=${encodeURIComponent(pathsList.join(','))}` : '';
      const res = await effectiveFetch(`${endpoint}/status${query}`, {
        method: 'GET',
        headers: { 'x-svadmin-bridge': '1' },
      });
      if (!res.ok) {
        bridgeConnected = false;
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        bridgeToken?: string;
        localFiles?: Record<string, string>;
        materialState?: MaterialStateSnapshot;
      };
      if (data?.ok && typeof data.bridgeToken === 'string') {
        bridgeConnected = true;
        bridgeToken = data.bridgeToken;
        bridgeLocalFiles = data.localFiles ?? {};
        bridgeMaterialState = data.materialState;
      }
    } catch {
      bridgeConnected = false;
    }
  }

  $effect(() => {
    const endpoint = resolvedBridgeEndpoint;
    if (!endpoint) {
      bridgeConnected = false;
      return;
    }
    const allPaths = activeManifest.blocks.flatMap((b) => b.files.map((f) => f.path));
    void untrack(() => probeDevBridge(endpoint, allPaths));
  });

  async function installBlockViaBridge(blockName: string): Promise<void> {
    if (!resolvedBridgeEndpoint || !bridgeToken || !effectiveFetch) return;
    installingBlock = blockName;
    registryError = null;
    try {
      const res = await effectiveFetch(`${resolvedBridgeEndpoint}/install`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-svadmin-bridge': '1',
          'x-svadmin-bridge-token': bridgeToken,
        },
        body: JSON.stringify({
          blockName,
          manifest: activeManifest,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        installedOrder?: string[];
        writtenFiles?: string[];
        conflictFiles?: string[];
        localFiles?: Record<string, string>;
        materialState?: MaterialStateSnapshot;
      };
      if (!res.ok || data.error) {
        registryError = data.error ?? `Bridge install failed (${res.status})`;
        return;
      }
      if (data.localFiles) {
        bridgeLocalFiles = { ...(bridgeLocalFiles ?? {}), ...data.localFiles };
      }
      if (data.materialState) {
        bridgeMaterialState = data.materialState;
      }
      const written = data.writtenFiles ?? [];
      installedNotice = isZh
        ? `已安装 ${blockName}（写入 ${written.length} 个文件）`
        : `Installed ${blockName} (${written.length} file(s) written)`;
      onBlockInstalled?.({
        blockName,
        installedOrder: data.installedOrder ?? [blockName],
        writtenFiles: written,
      });
    } catch (err) {
      registryError = err instanceof Error ? err.message : String(err);
    } finally {
      installingBlock = null;
    }
  }

  const normalizedBlocks = $derived(
    activeManifest.blocks.map((item) => ({
      ...item,
      resolvedCategory: inferBlockRegistryCategory(item),
      displayTitle: isZh ? (item.titleZh ?? item.title) : item.title,
      displaySummary: isZh ? (item.descriptionZh ?? item.description) : item.description,
    })),
  );

  const CATEGORY_META: readonly {
    readonly key: 'all' | BlockRegistryCategory;
    readonly zh: string;
    readonly en: string;
  }[] = [
    { key: 'all', zh: '全部物料', en: 'All Blocks' },
    { key: 'list', zh: '列表页', en: 'List' },
    { key: 'form', zh: '表单页', en: 'Form' },
    { key: 'dashboard', zh: '分析看板', en: 'Dashboard' },
    { key: 'detail', zh: '详情档案', en: 'Detail' },
    { key: 'settings', zh: '设置中心', en: 'Settings' },
    { key: 'workflow', zh: '流程编排', en: 'Workflow' },
    { key: 'ai', zh: 'AI 协同', en: 'AI Copilot' },
  ];

  const visibleCategories = $derived.by(() => {
    const present = new Set(normalizedBlocks.map((b) => b.resolvedCategory));
    return CATEGORY_META.filter(
      (cat) =>
        cat.key === 'all' ||
        cat.key === 'list' ||
        cat.key === 'form' ||
        cat.key === 'dashboard' ||
        cat.key === 'detail' ||
        cat.key === 'ai' ||
        present.has(cat.key),
    );
  });

  const filteredBlocks = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedBlocks.filter((blk) => {
      if (activeCategory !== 'all' && blk.resolvedCategory !== activeCategory) return false;
      if (!q) return true;
      return (
        blk.name.toLowerCase().includes(q) ||
        blk.title.toLowerCase().includes(q) ||
        (blk.titleZh?.toLowerCase().includes(q) ?? false) ||
        blk.description.toLowerCase().includes(q) ||
        (blk.descriptionZh?.toLowerCase().includes(q) ?? false) ||
        blk.requires.some((r) => r.toLowerCase().includes(q))
      );
    });
  });

  const activeBlock = $derived(
    filteredBlocks.find((b) => b.name === selectedBlockName) ??
      filteredBlocks[0] ??
      normalizedBlocks[0],
  );
  const activeFile = $derived(
    activeBlock?.files.find((f) => f.path === selectedFilePath) ?? activeBlock?.files[0],
  );

  const resolvedDag = $derived.by(() => {
    if (!activeBlock) return null;
    try {
      return resolveBlockInstallOrder(activeManifest, activeBlock.name);
    } catch {
      return null;
    }
  });

  const viewportWidthStyle = $derived(
    viewport === 'mobile' ? 'max-width: 375px;' : viewport === 'tablet' ? 'max-width: 768px;' : 'max-width: 100%;',
  );
  const registryFlagArg = $derived(registryUrl?.trim() ? ` --block-registry ${registryUrl.trim()}` : '');

  function cliCommandFor(name: string): string {
    return `bunx @svadmin/create add block ${name}${registryFlagArg}`;
  }

  async function copyText(key: string, text: string): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text).catch(() => {});
    }
    copiedKey = key;
    setTimeout(() => {
      if (copiedKey === key) copiedKey = null;
    }, 1500);
  }
</script>

<section
  class="svadmin-block-gallery"
  data-svadmin-component="BlockGalleryShowcase"
  data-testid="block-gallery-showcase"
  data-registry-name={activeManifest.name}
  data-registry-schema={activeManifest.$schemaVersion}
  data-dev-bridge={bridgeConnected ? 'connected' : 'offline'}
>
  <header class="svadmin-block-gallery__head">
    <div>
      <div class="svadmin-block-gallery__title-row">
        <h3 class="svadmin-block-gallery__title">
          {isZh ? '企业级页面区块物料市场 (Block Gallery)' : 'Enterprise Page Block Gallery'}
        </h3>
        <span class="svadmin-block-gallery__schema-pill" data-testid="block-gallery-schema-badge">
          {BLOCK_REGISTRY_SCHEMA_VERSION} · {activeManifest.name} ({activeManifest.blocks.length})
        </span>
        {#if bridgeConnected}
          <span class="svadmin-block-gallery__status-pill" data-testid="block-gallery-bridge-pill">
            {isZh ? '本地 Vite 工程桥已连接' : 'Vite Workspace Bridge Connected'}
          </span>
        {/if}
        {#if loadingRegistry}
          <span class="svadmin-block-gallery__status-pill" data-testid="block-gallery-loading">
            {isZh ? '正在拉取静态清单…' : 'Fetching manifest…'}
          </span>
        {/if}
      </div>
      <p class="svadmin-block-gallery__sub">
        {isZh
          ? '直连 @svadmin/create 远程/静态 JSON Schema 清单，支持 SHA-256 完整性校验、requires 拓扑解析与实时 --diff 预览'
          : 'Powered by @svadmin/create svadmin-block-registry/v1 JSON Schema with SHA-256 verification, DAG resolution, and live --diff preview'}
      </p>
    </div>

    <div class="svadmin-block-gallery__controls">
      <button
        type="button"
        class="svadmin-block-gallery__action-btn"
        data-testid="block-gallery-json-toggle"
        onclick={() => {
          showJsonDrawer = !showJsonDrawer;
        }}
      >
        {showJsonDrawer
          ? (isZh ? '收起 JSON 清单' : 'Close JSON')
          : (isZh ? '导入 / 检视 JSON 清单' : 'Inspect / Load JSON')}
      </button>

      {#if registryUrl}
        <button
          type="button"
          class="svadmin-block-gallery__action-btn"
          data-testid="block-gallery-reload-btn"
          onclick={() => {
            customPastedManifest = null;
            if (registryUrl) void loadFromUrl(registryUrl);
          }}
        >
          {isZh ? '重载远程清单' : 'Reload Registry'}
        </button>
      {/if}

      <div class="svadmin-block-gallery__seg" role="group" aria-label="Viewport size">
        {#each [
          { key: 'desktop' as const, label: isZh ? '桌面端' : 'Desktop' },
          { key: 'tablet' as const, label: isZh ? '平板 (768px)' : 'Tablet' },
          { key: 'mobile' as const, label: isZh ? '移动端 (375px)' : 'Mobile' },
        ] as vp (vp.key)}
          <button
            type="button"
            data-viewport-btn={vp.key}
            data-active={viewport === vp.key ? 'true' : undefined}
            onclick={() => {
              viewport = vp.key;
            }}
          >
            {vp.label}
          </button>
        {/each}
      </div>
    </div>
  </header>

  {#if effectiveError}
    <div class="svadmin-block-gallery__alert" role="alert" data-testid="block-gallery-error">
      <strong>{isZh ? '注册表清单校验异常：' : 'Registry validation error: '}</strong>
      <span>{effectiveError}</span>
    </div>
  {/if}

  {#if installedNotice}
    <div class="svadmin-block-gallery__status-pill" role="status" data-testid="block-gallery-installed-notice">
      {installedNotice}
    </div>
  {/if}

  {#if showJsonDrawer}
    <BlockGalleryJsonDrawer
      initialJson={JSON.stringify(activeManifest, null, 2)}
      hasCustomOverride={customPastedManifest !== null}
      {isZh}
      onApply={(parsed) => {
        customPastedManifest = parsed;
        selectedBlockName = parsed.blocks[0]?.name ?? '';
        showJsonDrawer = false;
        onManifestLoad?.(parsed);
      }}
      onReset={() => {
        customPastedManifest = null;
        showJsonDrawer = false;
      }}
    />
  {/if}

  <div class="svadmin-block-gallery__filter-bar">
    <div class="svadmin-block-gallery__cats" role="tablist">
      {#each visibleCategories as cat (cat.key)}
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === cat.key}
          data-block-cat={cat.key}
          data-active={activeCategory === cat.key ? 'true' : undefined}
          onclick={() => {
            activeCategory = cat.key;
          }}
        >
          {isZh ? cat.zh : cat.en}
        </button>
      {/each}
    </div>

    <input
      type="search"
      class="svadmin-block-gallery__search"
      data-testid="block-gallery-search"
      placeholder={isZh ? '搜索区块名、标题或依赖包…' : 'Filter blocks by name, title, or dependency…'}
      bind:value={searchQuery}
    />
  </div>

  <div class="svadmin-block-gallery__layout">
    <div class="svadmin-block-gallery__list" data-testid="block-gallery-list">
      {#each filteredBlocks as blk (blk.name)}
        <div
          class="svadmin-block-gallery__item"
          data-block-card={blk.name}
          data-selected={activeBlock?.name === blk.name ? 'true' : undefined}
        >
          <button
            type="button"
            class="svadmin-block-gallery__pick"
            onclick={() => {
              selectedBlockName = blk.name;
              selectedFilePath = blk.files[0]?.path ?? '';
            }}
          >
            <div class="svadmin-block-gallery__pick-top">
              <strong>{blk.displayTitle}</strong>
              <span class="svadmin-block-gallery__ver">v{blk.version}</span>
            </div>
            <span>{blk.displaySummary}</span>
          </button>
          <div class="svadmin-block-gallery__cmd-row">
            <code>{cliCommandFor(blk.name)}</code>
            <div class="svadmin-block-gallery__cmd-btns">
              {#if bridgeConnected}
                <button
                  type="button"
                  class="svadmin-block-gallery__copy svadmin-block-gallery__copy--primary"
                  data-install-block={blk.name}
                  disabled={installingBlock === blk.name}
                  onclick={() => {
                    selectedBlockName = blk.name;
                    void installBlockViaBridge(blk.name);
                  }}
                >
                  {installingBlock === blk.name
                    ? (isZh ? '安装中…' : 'Installing…')
                    : (isZh ? '一键安装' : 'Install')}
                </button>
              {/if}
              <button
                type="button"
                class="svadmin-block-gallery__copy"
                data-diff-jump={blk.name}
                onclick={() => {
                  selectedBlockName = blk.name;
                  selectedFilePath = blk.files[0]?.path ?? '';
                  stageTab = 'diff';
                }}
              >
                --diff
              </button>
              <button
                type="button"
                class="svadmin-block-gallery__copy"
                data-copy-block={blk.name}
                onclick={() => void copyText(blk.name, cliCommandFor(blk.name))}
              >
                {copiedKey === blk.name ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制命令' : 'Copy CLI')}
              </button>
            </div>
          </div>
        </div>
      {/each}
    </div>

    {#if activeBlock}
      <div class="svadmin-block-gallery__stage-col">
        <div class="svadmin-block-gallery__stage-tabs" role="tablist">
          {#each [
            { key: 'preview' as const, label: isZh ? '视口与 DAG 拓扑预览' : 'Viewport & DAG Preview' },
            { key: 'files' as const, label: isZh ? `物料源码 (${activeBlock.files.length})` : `Registry Files (${activeBlock.files.length})` },
            { key: 'diff' as const, label: isZh ? '实时 --diff 补丁预览' : 'Live --diff Preview' },
          ] as tab (tab.key)}
            <button
              type="button"
              role="tab"
              aria-selected={stageTab === tab.key}
              data-stage-tab={tab.key}
              data-active={stageTab === tab.key ? 'true' : undefined}
              onclick={() => {
                stageTab = tab.key;
              }}
            >
              {tab.label}
            </button>
          {/each}
        </div>

        <div class="svadmin-block-gallery__stage-wrap">
          {#if stageTab === 'preview'}
            <div
              class="svadmin-block-gallery__viewport"
              data-testid="block-gallery-viewport"
              data-viewport={viewport}
              style={viewportWidthStyle}
            >
              <div class="svadmin-block-gallery__chrome">
                <span class="svadmin-block-gallery__badge">{activeBlock.resolvedCategory.toUpperCase()}</span>
                <strong>{activeBlock.displayTitle} ({activeBlock.name})</strong>
                <span class="svadmin-block-gallery__vp-tag">v{activeBlock.version} · ui {activeBlock.peerRange} · {viewport}</span>
              </div>
              <div class="svadmin-block-gallery__wireframe">
                <p class="svadmin-block-gallery__wf-desc">{activeBlock.displaySummary}</p>
                <div class="svadmin-block-gallery__wf-grid">
                  <div class="svadmin-block-gallery__wf-box">KPI / Toolbar ({activeBlock.files.length} file{activeBlock.files.length > 1 ? 's' : ''})</div>
                  <div class="svadmin-block-gallery__wf-box">Schema / Query Controls</div>
                  <div class="svadmin-block-gallery__wf-box svadmin-block-gallery__wf-box--wide">
                    Primary Workspace ({activeBlock.files[0]?.path ?? activeBlock.name})
                  </div>
                </div>
                {#if activeBlock.requires.length > 0}
                  <div class="svadmin-block-gallery__deps" data-testid="block-gallery-requires">
                    {isZh ? '声明依赖 (requires): ' : 'Declared requires: '}
                    <code>{activeBlock.requires.join(', ')}</code>
                  </div>
                {/if}
                {#if resolvedDag}
                  <div class="svadmin-block-gallery__deps" data-testid="block-gallery-dag-order">
                    {isZh ? '拓扑安装顺序 (DAG blockOrder): ' : 'Topological install order: '}
                    <code>{resolvedDag.blockOrder.map((b) => `${b.name}@${b.version}`).join(' -> ')}</code>
                  </div>
                {/if}
                {#if activeBlock.registrationHint}
                  <div class="svadmin-block-gallery__deps">
                    {isZh ? '路由挂载提示: ' : 'Registration hint: '}
                    <span>{activeBlock.registrationHint}</span>
                  </div>
                {/if}
              </div>
            </div>
          {:else if stageTab === 'files'}
            <div class="svadmin-block-gallery__files-view" data-testid="block-gallery-files-view">
              <div class="svadmin-block-gallery__file-tabs">
                {#each activeBlock.files as f (f.path)}
                  <button
                    type="button"
                    data-registry-file-tab={f.path}
                    data-active={activeFile?.path === f.path ? 'true' : undefined}
                    onclick={() => {
                      selectedFilePath = f.path;
                    }}
                  >
                    {f.path}
                  </button>
                {/each}
              </div>
              {#if activeFile}
                <div class="svadmin-block-gallery__file-meta">
                  <span>SHA-256: <code data-testid="block-gallery-file-sha">{activeFile.sha256}</code></span>
                  <button
                    type="button"
                    class="svadmin-block-gallery__copy"
                    onclick={() => void copyText(`file:${activeFile.path}`, activeFile.content)}
                  >
                    {copiedKey === `file:${activeFile.path}` ? (isZh ? '已复制源码' : 'Copied') : (isZh ? '复制源码' : 'Copy Source')}
                  </button>
                </div>
                <pre class="svadmin-block-gallery__code" data-testid="block-gallery-file-source"><code>{activeFile.content}</code></pre>
              {/if}
            </div>
          {:else}
            <BlockGalleryDiffPanel
              manifest={activeManifest}
              block={activeBlock}
              {isZh}
              {...(effectiveLocalFiles !== undefined ? { localFiles: effectiveLocalFiles } : {})}
              {...(effectiveMaterialState !== undefined ? { materialState: effectiveMaterialState } : {})}
              {...(registryUrl?.trim() ? { registrySourceLabel: registryUrl.trim() } : {})}
            />
          {/if}
        </div>
      </div>
    {/if}
  </div>
</section>

<style>
  .svadmin-block-gallery {
    display: flex; flex-direction: column; gap: 0.875rem; padding: 1rem;
    border: 1px solid var(--border); border-radius: 0.75rem; background: var(--card); color: var(--foreground);
  }
  .svadmin-block-gallery__head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 0.75rem; }
  .svadmin-block-gallery__title-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .svadmin-block-gallery__title { margin: 0; font-size: 1rem; font-weight: 600; }
  .svadmin-block-gallery__schema-pill,
  .svadmin-block-gallery__status-pill {
    padding: 0.125rem 0.5rem; border: 1px solid var(--border); border-radius: 999px;
    background: var(--background); color: var(--muted-foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.6875rem;
  }
  .svadmin-block-gallery__status-pill { color: var(--primary); border-color: var(--primary); }
  .svadmin-block-gallery__sub { margin: 0.25rem 0 0; color: var(--muted-foreground); font-size: 0.75rem; }
  .svadmin-block-gallery__controls { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .svadmin-block-gallery__action-btn {
    height: 1.875rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.375rem;
    background: var(--background); color: var(--foreground); font-size: 0.75rem; cursor: pointer;
  }
  .svadmin-block-gallery__alert {
    padding: 0.5rem 0.75rem; border: 1px solid var(--destructive); border-radius: 0.5rem;
    background: var(--background); color: var(--destructive); font-size: 0.75rem;
  }
  .svadmin-block-gallery__filter-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .svadmin-block-gallery__search {
    height: 1.875rem; min-width: 14rem; padding: 0 0.625rem; border: 1px solid var(--border);
    border-radius: 0.375rem; background: var(--background); color: var(--foreground); font-size: 0.75rem;
  }
  .svadmin-block-gallery__seg,
  .svadmin-block-gallery__cats,
  .svadmin-block-gallery__stage-tabs,
  .svadmin-block-gallery__file-tabs { display: flex; flex-wrap: wrap; gap: 0.375rem; }
  .svadmin-block-gallery__seg button,
  .svadmin-block-gallery__cats button,
  .svadmin-block-gallery__stage-tabs button,
  .svadmin-block-gallery__file-tabs button {
    height: 1.875rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.375rem;
    background: var(--background); color: var(--muted-foreground); font-size: 0.75rem; cursor: pointer;
  }
  .svadmin-block-gallery__seg button[data-active='true'],
  .svadmin-block-gallery__cats button[data-active='true'],
  .svadmin-block-gallery__stage-tabs button[data-active='true'],
  .svadmin-block-gallery__file-tabs button[data-active='true'] {
    border-color: var(--primary); background: var(--accent); color: var(--primary); font-weight: 600;
  }
  .svadmin-block-gallery__layout { display: grid; grid-template-columns: minmax(16rem, 22rem) minmax(0, 1fr); gap: 1rem; }
  @media (max-width: 860px) { .svadmin-block-gallery__layout { grid-template-columns: 1fr; } }
  .svadmin-block-gallery__list { display: flex; flex-direction: column; gap: 0.5rem; max-height: 30rem; overflow-y: auto; padding-inline-end: 0.25rem; }
  .svadmin-block-gallery__item { border: 1px solid var(--border); border-radius: 0.5rem; padding: 0.625rem; background: var(--background); }
  .svadmin-block-gallery__item[data-selected='true'] { border-color: var(--primary); }
  .svadmin-block-gallery__pick {
    display: flex; width: 100%; flex-direction: column; gap: 0.2rem; border: 0; padding: 0;
    background: transparent; color: inherit; text-align: start; cursor: pointer;
  }
  .svadmin-block-gallery__pick-top { display: flex; align-items: center; justify-content: space-between; gap: 0.4rem; }
  .svadmin-block-gallery__pick strong { font-size: 0.8125rem; }
  .svadmin-block-gallery__ver { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.625rem; color: var(--muted-foreground); }
  .svadmin-block-gallery__pick span { color: var(--muted-foreground); font-size: 0.6875rem; }
  .svadmin-block-gallery__cmd-row {
    margin-top: 0.5rem; display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
    padding-top: 0.375rem; border-top: 1px dashed var(--border);
  }
  .svadmin-block-gallery__cmd-row code { font-size: 0.6875rem; color: var(--muted-foreground); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .svadmin-block-gallery__cmd-btns { display: inline-flex; gap: 0.25rem; flex-shrink: 0; }
  .svadmin-block-gallery__copy {
    height: 1.5rem; padding: 0 0.45rem; border: 1px solid var(--border); border-radius: 0.25rem;
    background: var(--card); color: var(--foreground); font-size: 0.6875rem; cursor: pointer; flex-shrink: 0;
  }
  .svadmin-block-gallery__copy--primary {
    border-color: var(--primary); background: var(--primary); color: var(--primary-foreground);
  }
  .svadmin-block-gallery__stage-col { display: flex; flex-direction: column; gap: 0.625rem; min-width: 0; }
  .svadmin-block-gallery__stage-wrap {
    display: flex; justify-content: center; align-items: flex-start; padding: 0.75rem;
    border: 1px dashed var(--border); border-radius: 0.625rem; background: var(--muted);
  }
  .svadmin-block-gallery__viewport {
    width: 100%; border: 1px solid var(--border); border-radius: 0.5rem;
    background: var(--card); overflow: hidden; transition: max-width 180ms ease;
  }
  .svadmin-block-gallery__chrome {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem;
    padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--border); background: var(--background); font-size: 0.75rem;
  }
  .svadmin-block-gallery__badge,
  .svadmin-block-gallery__vp-tag { padding: 0.1rem 0.4rem; border-radius: 0.25rem; background: var(--muted); font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-block-gallery__wireframe { padding: 1rem; display: flex; flex-direction: column; gap: 0.75rem; }
  .svadmin-block-gallery__wf-desc { margin: 0; font-size: 0.75rem; color: var(--muted-foreground); }
  .svadmin-block-gallery__wf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .svadmin-block-gallery__wf-box {
    padding: 0.75rem; border: 1px solid var(--border); border-radius: 0.375rem;
    background: var(--background); font-size: 0.75rem; text-align: center; color: var(--muted-foreground);
  }
  .svadmin-block-gallery__wf-box--wide { grid-column: 1 / -1; min-height: 5rem; display: grid; place-items: center; font-weight: 500; color: var(--foreground); }
  .svadmin-block-gallery__deps { font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-block-gallery__files-view { width: 100%; display: flex; flex-direction: column; gap: 0.5rem; }
  .svadmin-block-gallery__file-meta { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-block-gallery__code {
    margin: 0; padding: 0.75rem; max-height: 18rem; overflow: auto; border: 1px solid var(--border);
    border-radius: 0.5rem; background: var(--card); font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem; line-height: 1.45;
  }
</style>
