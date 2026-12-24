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
  class="svadmin-block-gallery flex flex-col gap-3.5 rounded-xl border border-border bg-card p-4 text-foreground"
  data-svadmin-component="BlockGalleryShowcase"
  data-testid="block-gallery-showcase"
  data-registry-name={activeManifest.name}
  data-registry-schema={activeManifest.$schemaVersion}
  data-dev-bridge={bridgeConnected ? 'connected' : 'offline'}
>
  <header class="svadmin-block-gallery__head flex flex-wrap items-start justify-between gap-3">
    <div>
      <div class="svadmin-block-gallery__title-row flex flex-wrap items-center gap-2">
        <h3 class="svadmin-block-gallery__title m-0 text-base font-semibold">
          {isZh ? '企业级页面区块物料市场 (Block Gallery)' : 'Enterprise Page Block Gallery'}
        </h3>
        <span class="svadmin-block-gallery__schema-pill rounded-full border border-border bg-background px-2 py-0.5 font-mono text-[0.6875rem] text-muted-foreground" data-testid="block-gallery-schema-badge">
          {BLOCK_REGISTRY_SCHEMA_VERSION} · {activeManifest.name} ({activeManifest.blocks.length})
        </span>
        {#if bridgeConnected}
          <span class="svadmin-block-gallery__status-pill rounded-full border border-primary bg-background px-2 py-0.5 font-mono text-[0.6875rem] text-primary" data-testid="block-gallery-bridge-pill">
            {isZh ? '本地 Vite 工程桥已连接' : 'Vite Workspace Bridge Connected'}
          </span>
        {/if}
        {#if loadingRegistry}
          <span class="svadmin-block-gallery__status-pill rounded-full border border-primary bg-background px-2 py-0.5 font-mono text-[0.6875rem] text-primary" data-testid="block-gallery-loading">
            {isZh ? '正在拉取静态清单…' : 'Fetching manifest…'}
          </span>
        {/if}
      </div>
      <p class="svadmin-block-gallery__sub mt-1 mb-0 text-xs text-muted-foreground">
        {isZh
          ? '直连 @svadmin/create 远程/静态 JSON Schema 清单，支持 SHA-256 完整性校验、requires 拓扑解析与实时 --diff 预览'
          : 'Powered by @svadmin/create svadmin-block-registry/v1 JSON Schema with SHA-256 verification, DAG resolution, and live --diff preview'}
      </p>
    </div>

    <div class="svadmin-block-gallery__controls flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="svadmin-block-gallery__action-btn h-[1.875rem] cursor-pointer rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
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
          class="svadmin-block-gallery__action-btn h-[1.875rem] cursor-pointer rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
          data-testid="block-gallery-reload-btn"
          onclick={() => {
            customPastedManifest = null;
            if (registryUrl) void loadFromUrl(registryUrl);
          }}
        >
          {isZh ? '重载远程清单' : 'Reload Registry'}
        </button>
      {/if}

      <div class="svadmin-block-gallery__seg flex flex-wrap gap-1.5" role="group" aria-label="Viewport size">
        {#each [
          { key: 'desktop' as const, label: isZh ? '桌面端' : 'Desktop' },
          { key: 'tablet' as const, label: isZh ? '平板 (768px)' : 'Tablet' },
          { key: 'mobile' as const, label: isZh ? '移动端 (375px)' : 'Mobile' },
        ] as vp (vp.key)}
          <button
            type="button"
            class="h-[1.875rem] cursor-pointer rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground data-[active=true]:border-primary data-[active=true]:bg-accent data-[active=true]:font-semibold data-[active=true]:text-primary"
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
    <div class="svadmin-block-gallery__alert rounded-lg border border-destructive bg-background px-3 py-2 text-xs text-destructive" role="alert" data-testid="block-gallery-error">
      <strong>{isZh ? '注册表清单校验异常：' : 'Registry validation error: '}</strong>
      <span>{effectiveError}</span>
    </div>
  {/if}

  {#if installedNotice}
    <div class="svadmin-block-gallery__status-pill rounded-full border border-primary bg-background px-2 py-0.5 font-mono text-[0.6875rem] text-primary" role="status" data-testid="block-gallery-installed-notice">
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

  <div class="svadmin-block-gallery__filter-bar flex flex-wrap items-center justify-between gap-2">
    <div class="svadmin-block-gallery__cats flex flex-wrap gap-1.5" role="tablist">
      {#each visibleCategories as cat (cat.key)}
        <button
          type="button"
          role="tab"
          class="h-[1.875rem] cursor-pointer rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground data-[active=true]:border-primary data-[active=true]:bg-accent data-[active=true]:font-semibold data-[active=true]:text-primary"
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
      class="svadmin-block-gallery__search h-[1.875rem] min-w-56 rounded-md border border-border bg-background px-2.5 text-xs text-foreground"
      data-testid="block-gallery-search"
      placeholder={isZh ? '搜索区块名、标题或依赖包…' : 'Filter blocks by name, title, or dependency…'}
      bind:value={searchQuery}
    />
  </div>

  <div class="svadmin-block-gallery__layout grid grid-cols-1 gap-4 min-[861px]:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
    <div class="svadmin-block-gallery__list flex max-h-120 flex-col gap-2 overflow-y-auto pe-1" data-testid="block-gallery-list">
      {#each filteredBlocks as blk (blk.name)}
        <div
          class="svadmin-block-gallery__item rounded-lg border border-border bg-background p-2.5 data-[selected=true]:border-primary"
          data-block-card={blk.name}
          data-selected={activeBlock?.name === blk.name ? 'true' : undefined}
        >
          <button
            type="button"
            class="svadmin-block-gallery__pick flex w-full cursor-pointer flex-col gap-1 border-0 bg-transparent p-0 text-start text-inherit [&_span]:text-[0.6875rem] [&_span]:text-muted-foreground [&_strong]:text-[0.8125rem]"
            onclick={() => {
              selectedBlockName = blk.name;
              selectedFilePath = blk.files[0]?.path ?? '';
            }}
          >
            <div class="svadmin-block-gallery__pick-top flex items-center justify-between gap-1.5">
              <strong>{blk.displayTitle}</strong>
              <span class="svadmin-block-gallery__ver font-mono !text-[0.625rem] text-muted-foreground">v{blk.version}</span>
            </div>
            <span>{blk.displaySummary}</span>
          </button>
          <div class="svadmin-block-gallery__cmd-row mt-2 flex items-center justify-between gap-2 border-t border-dashed border-border pt-1.5">
            <code class="truncate text-[0.6875rem] text-muted-foreground">{cliCommandFor(blk.name)}</code>
            <div class="svadmin-block-gallery__cmd-btns inline-flex shrink-0 gap-1">
              {#if bridgeConnected}
                <button
                  type="button"
                  class="svadmin-block-gallery__copy svadmin-block-gallery__copy--primary h-6 shrink-0 cursor-pointer rounded border border-primary bg-primary px-2 text-[0.6875rem] text-primary-foreground"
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
                class="svadmin-block-gallery__copy h-6 shrink-0 cursor-pointer rounded border border-border bg-card px-2 text-[0.6875rem] text-foreground"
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
                class="svadmin-block-gallery__copy h-6 shrink-0 cursor-pointer rounded border border-border bg-card px-2 text-[0.6875rem] text-foreground"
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
      <div class="svadmin-block-gallery__stage-col flex min-w-0 flex-col gap-2.5">
        <div class="svadmin-block-gallery__stage-tabs flex flex-wrap gap-1.5" role="tablist">
          {#each [
            { key: 'preview' as const, label: isZh ? '视口与 DAG 拓扑预览' : 'Viewport & DAG Preview' },
            { key: 'files' as const, label: isZh ? `物料源码 (${activeBlock.files.length})` : `Registry Files (${activeBlock.files.length})` },
            { key: 'diff' as const, label: isZh ? '实时 --diff 补丁预览' : 'Live --diff Preview' },
          ] as tab (tab.key)}
            <button
              type="button"
              role="tab"
              class="h-[1.875rem] cursor-pointer rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground data-[active=true]:border-primary data-[active=true]:bg-accent data-[active=true]:font-semibold data-[active=true]:text-primary"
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

        <div class="svadmin-block-gallery__stage-wrap flex items-start justify-center rounded-[0.625rem] border border-dashed border-border bg-muted p-3">
          {#if stageTab === 'preview'}
            <div
              class="svadmin-block-gallery__viewport w-full overflow-hidden rounded-lg border border-border bg-card transition-[max-width] duration-180 ease-out"
              data-testid="block-gallery-viewport"
              data-viewport={viewport}
              style={viewportWidthStyle}
            >
              <div class="svadmin-block-gallery__chrome flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-3 py-2 text-xs">
                <span class="svadmin-block-gallery__badge rounded bg-muted px-1.5 py-0.5 text-[0.6875rem] text-muted-foreground">{activeBlock.resolvedCategory.toUpperCase()}</span>
                <strong>{activeBlock.displayTitle} ({activeBlock.name})</strong>
                <span class="svadmin-block-gallery__vp-tag rounded bg-muted px-1.5 py-0.5 text-[0.6875rem] text-muted-foreground">v{activeBlock.version} · ui {activeBlock.peerRange} · {viewport}</span>
              </div>
              <div class="svadmin-block-gallery__wireframe flex flex-col gap-3 p-4">
                <p class="svadmin-block-gallery__wf-desc m-0 text-xs text-muted-foreground">{activeBlock.displaySummary}</p>
                <div class="svadmin-block-gallery__wf-grid grid grid-cols-2 gap-2">
                  <div class="svadmin-block-gallery__wf-box rounded-md border border-border bg-background p-3 text-center text-xs text-muted-foreground">KPI / Toolbar ({activeBlock.files.length} file{activeBlock.files.length > 1 ? 's' : ''})</div>
                  <div class="svadmin-block-gallery__wf-box rounded-md border border-border bg-background p-3 text-center text-xs text-muted-foreground">Schema / Query Controls</div>
                  <div class="svadmin-block-gallery__wf-box svadmin-block-gallery__wf-box--wide col-span-full grid min-h-20 place-items-center rounded-md border border-border bg-background p-3 text-center text-xs font-medium text-foreground">
                    Primary Workspace ({activeBlock.files[0]?.path ?? activeBlock.name})
                  </div>
                </div>
                {#if activeBlock.requires.length > 0}
                  <div class="svadmin-block-gallery__deps text-[0.6875rem] text-muted-foreground" data-testid="block-gallery-requires">
                    {isZh ? '声明依赖 (requires): ' : 'Declared requires: '}
                    <code>{activeBlock.requires.join(', ')}</code>
                  </div>
                {/if}
                {#if resolvedDag}
                  <div class="svadmin-block-gallery__deps text-[0.6875rem] text-muted-foreground" data-testid="block-gallery-dag-order">
                    {isZh ? '拓扑安装顺序 (DAG blockOrder): ' : 'Topological install order: '}
                    <code>{resolvedDag.blockOrder.map((b) => `${b.name}@${b.version}`).join(' -> ')}</code>
                  </div>
                {/if}
                {#if activeBlock.registrationHint}
                  <div class="svadmin-block-gallery__deps text-[0.6875rem] text-muted-foreground">
                    {isZh ? '路由挂载提示: ' : 'Registration hint: '}
                    <span>{activeBlock.registrationHint}</span>
                  </div>
                {/if}
              </div>
            </div>
          {:else if stageTab === 'files'}
            <div class="svadmin-block-gallery__files-view flex w-full flex-col gap-2" data-testid="block-gallery-files-view">
              <div class="svadmin-block-gallery__file-tabs flex flex-wrap gap-1.5">
                {#each activeBlock.files as f (f.path)}
                  <button
                    type="button"
                    class="h-[1.875rem] cursor-pointer rounded-md border border-border bg-background px-2.5 text-xs text-muted-foreground data-[active=true]:border-primary data-[active=true]:bg-accent data-[active=true]:font-semibold data-[active=true]:text-primary"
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
                <div class="svadmin-block-gallery__file-meta flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
                  <span>SHA-256: <code data-testid="block-gallery-file-sha">{activeFile.sha256}</code></span>
                  <button
                    type="button"
                    class="svadmin-block-gallery__copy h-6 shrink-0 cursor-pointer rounded border border-border bg-card px-2 text-[0.6875rem] text-foreground"
                    onclick={() => void copyText(`file:${activeFile.path}`, activeFile.content)}
                  >
                    {copiedKey === `file:${activeFile.path}` ? (isZh ? '已复制源码' : 'Copied') : (isZh ? '复制源码' : 'Copy Source')}
                  </button>
                </div>
                <pre class="svadmin-block-gallery__code m-0 max-h-72 overflow-auto rounded-lg border border-border bg-card p-3 font-mono text-[0.6875rem] leading-[1.45]" data-testid="block-gallery-file-source"><code>{activeFile.content}</code></pre>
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
