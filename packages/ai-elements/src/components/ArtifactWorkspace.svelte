<script module lang="ts">
  export type WorkspaceArtifactKind = 'openui' | 'code' | 'html' | 'markdown';
  export type WorkspaceArtifactTab = 'preview' | 'diff' | 'source';

  export interface WorkspaceArtifactVersion {
    readonly id: string;
    readonly version: number;
    readonly title: string;
    readonly kind: WorkspaceArtifactKind;
    readonly source: string;
    readonly previousSource?: string;
    readonly createdAt: number | string | Date;
  }
</script>

<script lang="ts">
  import { Check, Code2, Copy, Download, FileDiff, Eye, Maximize2, Minimize2, Route } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { useAIProviderContext, type AIProviderDirection } from '../ai-provider-context.js';
  import { cn } from '../utils.js';
  import {
    applyAIProviderClassPrefix,
    resolveAIProviderDefaults,
  } from './copilot-provider-defaults.js';

  type Props = {
    artifacts?: readonly WorkspaceArtifactVersion[];
    chat?: Snippet;
    previewSnippet?: Snippet<[WorkspaceArtifactVersion]>;
    openuiSnippet?: Snippet<[WorkspaceArtifactVersion]>;
    collapsed?: boolean;
    collapsible?: boolean;
    locale?: string | undefined;
    direction?: AIProviderDirection | undefined;
    class?: string;
    onCollapseChange?: (collapsed: boolean) => void;
    onClose?: () => void;
    onExportRoute?: (artifact: WorkspaceArtifactVersion) => void;
    onDownload?: (artifact: WorkspaceArtifactVersion) => void;
    onCopy?: (artifact: WorkspaceArtifactVersion, source: string) => void;
  };

  interface DiffRow {
    readonly type: 'context' | 'added' | 'removed';
    readonly text: string;
    readonly oldLine?: number;
    readonly newLine?: number;
  }

  interface DiffResult {
    readonly rows: readonly DiffRow[];
    readonly added: number;
    readonly removed: number;
  }

  let {
    artifacts = [],
    chat,
    previewSnippet,
    openuiSnippet,
    collapsed = $bindable(false),
    collapsible = true,
    locale,
    direction,
    class: className = '',
    onCollapseChange,
    onClose,
    onExportRoute,
    onDownload,
    onCopy,
  }: Props = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(
    resolveAIProviderDefaults(aiContext, {
      ...(locale === undefined ? {} : { locale }),
      ...(direction === undefined ? {} : { direction }),
    }),
  );

  let selectedId = $state<string | null>(null);
  let activeTab = $state<WorkspaceArtifactTab>('preview');
  let copied = $state(false);

  const selectedArtifact = $derived.by<WorkspaceArtifactVersion | undefined>(() => {
    if (artifacts.length === 0) return undefined;
    return artifacts.find((item) => item.id === selectedId) ?? artifacts[artifacts.length - 1];
  });

  $effect(() => {
    if (artifacts.length === 0) {
      selectedId = null;
      return;
    }
    if (!selectedId || !artifacts.some((item) => item.id === selectedId)) {
      selectedId = artifacts[artifacts.length - 1]?.id ?? null;
    }
  });

  function setCollapsed(next: boolean): void {
    if (collapsed === next) return;
    collapsed = next;
    onCollapseChange?.(next);
    if (next) onClose?.();
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    if (collapsible && !collapsed) {
      event.preventDefault();
      setCollapsed(true);
    }
  }

  function selectArtifact(id: string): void {
    selectedId = id;
    copied = false;
  }

  async function copySource(artifact: WorkspaceArtifactVersion): Promise<void> {
    try {
      await globalThis.navigator?.clipboard?.writeText(artifact.source);
    } catch {
      // Clipboard access can be unavailable in sandboxed previews; still confirm the action.
    }
    copied = true;
    onCopy?.(artifact, artifact.source);
    setTimeout(() => {
      copied = false;
    }, 1400);
  }

  function splitLines(text: string): string[] {
    return text.length === 0 ? [] : text.split('\n');
  }

  function computeDiff(previousSource: string, source: string): DiffResult {
    const oldLines = splitLines(previousSource);
    const newLines = splitLines(source);
    const rows: DiffRow[] = [];
    let added = 0;
    let removed = 0;

    if (oldLines.length === 0) {
      for (let i = 0; i < newLines.length; i += 1) {
        rows.push({ type: 'added', text: newLines[i] ?? '', newLine: i + 1 });
        added += 1;
      }
      return { rows, added, removed };
    }

    if (newLines.length === 0) {
      for (let i = 0; i < oldLines.length; i += 1) {
        rows.push({ type: 'removed', text: oldLines[i] ?? '', oldLine: i + 1 });
        removed += 1;
      }
      return { rows, added, removed };
    }

    const m = oldLines.length;
    const n = newLines.length;
    const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
    for (let i = m - 1; i >= 0; i -= 1) {
      for (let j = n - 1; j >= 0; j -= 1) {
        const row = dp[i];
        const nextRow = dp[i + 1];
        if (!row || !nextRow) continue;
        row[j] = oldLines[i] === newLines[j]
          ? (nextRow[j + 1] ?? 0) + 1
          : Math.max(nextRow[j] ?? 0, row[j + 1] ?? 0);
      }
    }

    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (oldLines[i] === newLines[j]) {
        rows.push({ type: 'context', text: oldLines[i] ?? '', oldLine: i + 1, newLine: j + 1 });
        i += 1;
        j += 1;
      } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
        rows.push({ type: 'removed', text: oldLines[i] ?? '', oldLine: i + 1 });
        removed += 1;
        i += 1;
      } else {
        rows.push({ type: 'added', text: newLines[j] ?? '', newLine: j + 1 });
        added += 1;
        j += 1;
      }
    }
    while (i < m) {
      rows.push({ type: 'removed', text: oldLines[i] ?? '', oldLine: i + 1 });
      removed += 1;
      i += 1;
    }
    while (j < n) {
      rows.push({ type: 'added', text: newLines[j] ?? '', newLine: j + 1 });
      added += 1;
      j += 1;
    }

    return { rows, added, removed };
  }

  const activeDiff = $derived.by<DiffResult>(() => {
    const artifact = selectedArtifact;
    if (!artifact || artifact.previousSource === undefined) {
      return { rows: [], added: 0, removed: 0 };
    }
    return computeDiff(artifact.previousSource, artifact.source);
  });

  const tabs: readonly { readonly id: WorkspaceArtifactTab; readonly label: string }[] = [
    { id: 'preview', label: 'Preview' },
    { id: 'diff', label: 'Diff' },
    { id: 'source', label: 'Source / Export' },
  ];
</script>

<svelte:window onkeydown={handleKeydown} />

<section
  class={cn(
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-artifact-workspace'),
    'grid min-h-0 w-full gap-3',
    collapsed ? 'is-collapsed grid-cols-[minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)_minmax(20rem,42%)]',
    className,
  )}
  dir={defaults.direction}
  data-locale={defaults.localeTag}
  data-testid="artifact-workspace"
  data-collapsed={collapsed ? 'true' : 'false'}
  data-selected-artifact-id={selectedArtifact?.id ?? ''}
>
  <div class="svadmin-artifact-workspace__chat relative flex min-w-0 flex-col gap-2" data-testid="artifact-workspace-chat">
    {@render chat?.()}
    {#if collapsed && collapsible}
      <button
        type="button"
        class="svadmin-artifact-workspace__expand absolute top-2 end-2 inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 py-1 text-xs text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
        data-testid="artifact-workspace-expand"
        aria-label="Expand artifact studio"
        onclick={() => setCollapsed(false)}
      >
        <Maximize2 size={14} aria-hidden="true" />
        <span>Artifacts</span>
      </button>
    {/if}
  </div>

  {#if !collapsed}
    <aside class="svadmin-artifact-workspace__studio flex min-w-0 flex-col overflow-hidden rounded-[4px] border border-border bg-card text-foreground" data-testid="artifact-studio" aria-label="Artifact studio">
      <header class="svadmin-artifact-workspace__header flex items-center gap-2 border-b border-border bg-[var(--svadmin-fill-1,var(--muted))] px-2.5 py-2">
        <div class="svadmin-artifact-workspace__heading flex min-w-0 flex-1 items-center gap-1.5">
          <span class="svadmin-artifact-workspace__title truncate text-[13px] font-semibold">{selectedArtifact?.title ?? 'Artifact Studio'}</span>
          {#if selectedArtifact}
            <span class="svadmin-artifact-workspace__kind rounded-full bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 text-[10px] text-muted-foreground" data-testid="artifact-kind">{selectedArtifact.kind}</span>
          {/if}
        </div>
        <div class="svadmin-artifact-workspace__versions flex items-center gap-1" role="tablist" aria-label="Artifact versions">
          {#each artifacts as artifact (artifact.id)}
            {@const isVerActive = selectedArtifact?.id === artifact.id}
            <button
              type="button"
              class="svadmin-artifact-workspace__version-btn inline-flex cursor-pointer items-center gap-1 rounded-[2px] border px-1.5 py-[3px] text-[11px] transition-colors {isVerActive
                ? 'is-active border-primary bg-primary/12 font-semibold text-foreground'
                : 'border-transparent bg-transparent text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground'}"
              data-testid={`artifact-version-v${artifact.version}`}
              data-artifact-id={artifact.id}
              aria-pressed={isVerActive}
              onclick={() => selectArtifact(artifact.id)}
            >
              v{artifact.version}
            </button>
          {/each}
        </div>
        {#if collapsible}
          <button
            type="button"
            class="svadmin-artifact-workspace__icon-btn inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-transparent bg-transparent p-1 text-[11px] text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
            data-testid="artifact-workspace-collapse"
            aria-label="Collapse artifact studio"
            onclick={() => setCollapsed(true)}
          >
            <Minimize2 size={14} aria-hidden="true" />
          </button>
        {/if}
      </header>

      <div class="svadmin-artifact-workspace__tabs flex items-center gap-1 border-b border-border px-2 py-1.5" role="tablist" aria-label="Artifact views">
        {#each tabs as tab (tab.id)}
          {@const isTabActive = activeTab === tab.id}
          <button
            type="button"
            role="tab"
            class="svadmin-artifact-workspace__tab inline-flex cursor-pointer items-center gap-1 rounded-[2px] border px-2 py-[3px] text-[11px] transition-colors {isTabActive
              ? 'is-active border-primary bg-primary/12 font-semibold text-foreground'
              : 'border-transparent bg-transparent text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground'}"
            aria-selected={isTabActive}
            data-testid={`artifact-tab-${tab.id}`}
            onclick={() => {
              activeTab = tab.id;
            }}
          >
            {#if tab.id === 'preview'}
              <Eye size={13} aria-hidden="true" />
            {:else if tab.id === 'diff'}
              <FileDiff size={13} aria-hidden="true" />
            {:else}
              <Code2 size={13} aria-hidden="true" />
            {/if}
            <span>{tab.label}</span>
          </button>
        {/each}
      </div>

      {#if !selectedArtifact}
        <div class="svadmin-artifact-workspace__empty p-4 text-xs text-muted-foreground" data-testid="artifact-empty">No artifact versions yet.</div>
      {:else if activeTab === 'preview'}
        <div class="svadmin-artifact-workspace__panel flex min-h-48 flex-1 flex-col gap-2 overflow-auto p-2.5" role="tabpanel" data-testid="artifact-panel-preview">
          {#if previewSnippet}
            {@render previewSnippet(selectedArtifact)}
          {:else if selectedArtifact.kind === 'openui' && openuiSnippet}
            {@render openuiSnippet(selectedArtifact)}
          {:else if selectedArtifact.kind === 'html'}
            <iframe
              class="svadmin-artifact-workspace__frame min-h-64 w-full flex-1 rounded-[4px] border border-border bg-card"
              data-testid="artifact-html-preview"
              title={selectedArtifact.title}
              sandbox="allow-scripts"
              srcdoc={selectedArtifact.source}
            ></iframe>
          {:else}
            <pre class="svadmin-artifact-workspace__pre m-0 overflow-auto rounded-[4px] bg-[var(--svadmin-fill-2,var(--muted))] p-2 font-mono text-[11px] leading-normal whitespace-pre-wrap break-words text-foreground" data-testid="artifact-source-preview"><code>{selectedArtifact.source}</code></pre>
          {/if}
        </div>
      {:else if activeTab === 'diff'}
        <div class="svadmin-artifact-workspace__panel flex min-h-48 flex-1 flex-col gap-2 overflow-auto p-2.5" role="tabpanel" data-testid="artifact-panel-diff">
          <div class="svadmin-artifact-workspace__diff-summary flex items-center gap-1.5">
            <span class="svadmin-artifact-workspace__badge svadmin-artifact-workspace__badge--added rounded-full bg-success/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-success" data-testid="artifact-diff-added">+{activeDiff.added}</span>
            <span class="svadmin-artifact-workspace__badge svadmin-artifact-workspace__badge--removed rounded-full bg-destructive/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-destructive" data-testid="artifact-diff-removed">-{activeDiff.removed}</span>
          </div>
          {#if selectedArtifact.previousSource === undefined}
            <p class="svadmin-artifact-workspace__muted m-0 text-xs text-muted-foreground" data-testid="artifact-diff-empty">No previous version to compare.</p>
          {:else}
            <div class="svadmin-artifact-workspace__diff flex flex-col overflow-auto rounded-[4px] border border-border font-mono text-[11px]" data-testid="artifact-diff-view" data-added={activeDiff.added} data-removed={activeDiff.removed}>
              {#each activeDiff.rows as row, index (index)}
                <div
                  class="svadmin-artifact-workspace__diff-row flex gap-1.5 px-1.5 py-0.5 whitespace-pre-wrap {row.type === 'added'
                    ? 'bg-success/12 text-success'
                    : row.type === 'removed'
                      ? 'bg-destructive/12 text-destructive'
                      : 'text-muted-foreground'}"
                  data-diff-type={row.type}
                >
                  <span class="svadmin-artifact-workspace__diff-marker w-3 shrink-0 text-center" aria-hidden="true">
                    {row.type === 'added' ? '+' : row.type === 'removed' ? '-' : ' '}
                  </span>
                  <span class="svadmin-artifact-workspace__diff-text min-w-0 flex-1">{row.text}</span>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {:else}
        <div class="svadmin-artifact-workspace__panel flex min-h-48 flex-1 flex-col gap-2 overflow-auto p-2.5" role="tabpanel" data-testid="artifact-panel-source">
          <div class="svadmin-artifact-workspace__actions flex items-center gap-1">
            <button
              type="button"
              class="svadmin-artifact-workspace__action-btn inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-1 text-[11px] text-foreground transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))]"
              data-testid="artifact-copy-source"
              onclick={() => void copySource(selectedArtifact)}
            >
              {#if copied}
                <Check size={13} aria-hidden="true" />
                <span>Copied</span>
              {:else}
                <Copy size={13} aria-hidden="true" />
                <span>Copy</span>
              {/if}
            </button>
            {#if onExportRoute}
              <button
                type="button"
                class="svadmin-artifact-workspace__action-btn inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-1 text-[11px] text-foreground transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))]"
                data-testid="artifact-export-route"
                onclick={() => onExportRoute(selectedArtifact)}
              >
                <Route size={13} aria-hidden="true" />
                <span>Export Route</span>
              </button>
            {/if}
            {#if onDownload}
              <button
                type="button"
                class="svadmin-artifact-workspace__action-btn inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-1 text-[11px] text-foreground transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))]"
                data-testid="artifact-download"
                onclick={() => onDownload(selectedArtifact)}
              >
                <Download size={13} aria-hidden="true" />
                <span>Download</span>
              </button>
            {/if}
          </div>
          <pre class="svadmin-artifact-workspace__pre m-0 overflow-auto rounded-[4px] bg-[var(--svadmin-fill-2,var(--muted))] p-2 font-mono text-[11px] leading-normal whitespace-pre-wrap break-words text-foreground" data-testid="artifact-source-code"><code>{selectedArtifact.source}</code></pre>
        </div>
      {/if}
    </aside>
  {/if}
</section>
