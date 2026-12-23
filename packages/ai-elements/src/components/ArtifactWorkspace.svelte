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
  class={cn(applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-artifact-workspace'), collapsed && 'is-collapsed', className)}
  dir={defaults.direction}
  data-locale={defaults.localeTag}
  data-testid="artifact-workspace"
  data-collapsed={collapsed ? 'true' : 'false'}
  data-selected-artifact-id={selectedArtifact?.id ?? ''}
>
  <div class="svadmin-artifact-workspace__chat" data-testid="artifact-workspace-chat">
    {@render chat?.()}
    {#if collapsed && collapsible}
      <button
        type="button"
        class="svadmin-artifact-workspace__expand"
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
    <aside class="svadmin-artifact-workspace__studio" data-testid="artifact-studio" aria-label="Artifact studio">
      <header class="svadmin-artifact-workspace__header">
        <div class="svadmin-artifact-workspace__heading">
          <span class="svadmin-artifact-workspace__title">{selectedArtifact?.title ?? 'Artifact Studio'}</span>
          {#if selectedArtifact}
            <span class="svadmin-artifact-workspace__kind" data-testid="artifact-kind">{selectedArtifact.kind}</span>
          {/if}
        </div>
        <div class="svadmin-artifact-workspace__versions" role="tablist" aria-label="Artifact versions">
          {#each artifacts as artifact (artifact.id)}
            <button
              type="button"
              class="svadmin-artifact-workspace__version-btn"
              class:is-active={selectedArtifact?.id === artifact.id}
              data-testid={`artifact-version-v${artifact.version}`}
              data-artifact-id={artifact.id}
              aria-pressed={selectedArtifact?.id === artifact.id}
              onclick={() => selectArtifact(artifact.id)}
            >
              v{artifact.version}
            </button>
          {/each}
        </div>
        {#if collapsible}
          <button
            type="button"
            class="svadmin-artifact-workspace__icon-btn"
            data-testid="artifact-workspace-collapse"
            aria-label="Collapse artifact studio"
            onclick={() => setCollapsed(true)}
          >
            <Minimize2 size={14} aria-hidden="true" />
          </button>
        {/if}
      </header>

      <div class="svadmin-artifact-workspace__tabs" role="tablist" aria-label="Artifact views">
        {#each tabs as tab (tab.id)}
          <button
            type="button"
            role="tab"
            class="svadmin-artifact-workspace__tab"
            class:is-active={activeTab === tab.id}
            aria-selected={activeTab === tab.id}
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
        <div class="svadmin-artifact-workspace__empty" data-testid="artifact-empty">No artifact versions yet.</div>
      {:else if activeTab === 'preview'}
        <div class="svadmin-artifact-workspace__panel" role="tabpanel" data-testid="artifact-panel-preview">
          {#if previewSnippet}
            {@render previewSnippet(selectedArtifact)}
          {:else if selectedArtifact.kind === 'openui' && openuiSnippet}
            {@render openuiSnippet(selectedArtifact)}
          {:else if selectedArtifact.kind === 'html'}
            <iframe
              class="svadmin-artifact-workspace__frame"
              data-testid="artifact-html-preview"
              title={selectedArtifact.title}
              sandbox="allow-scripts"
              srcdoc={selectedArtifact.source}
            ></iframe>
          {:else}
            <pre class="svadmin-artifact-workspace__pre" data-testid="artifact-source-preview"><code>{selectedArtifact.source}</code></pre>
          {/if}
        </div>
      {:else if activeTab === 'diff'}
        <div class="svadmin-artifact-workspace__panel" role="tabpanel" data-testid="artifact-panel-diff">
          <div class="svadmin-artifact-workspace__diff-summary">
            <span class="svadmin-artifact-workspace__badge svadmin-artifact-workspace__badge--added" data-testid="artifact-diff-added">+{activeDiff.added}</span>
            <span class="svadmin-artifact-workspace__badge svadmin-artifact-workspace__badge--removed" data-testid="artifact-diff-removed">-{activeDiff.removed}</span>
          </div>
          {#if selectedArtifact.previousSource === undefined}
            <p class="svadmin-artifact-workspace__muted" data-testid="artifact-diff-empty">No previous version to compare.</p>
          {:else}
            <div class="svadmin-artifact-workspace__diff" data-testid="artifact-diff-view" data-added={activeDiff.added} data-removed={activeDiff.removed}>
              {#each activeDiff.rows as row, index (index)}
                <div class="svadmin-artifact-workspace__diff-row" data-diff-type={row.type}>
                  <span class="svadmin-artifact-workspace__diff-marker" aria-hidden="true">
                    {row.type === 'added' ? '+' : row.type === 'removed' ? '-' : ' '}
                  </span>
                  <span class="svadmin-artifact-workspace__diff-text">{row.text}</span>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {:else}
        <div class="svadmin-artifact-workspace__panel" role="tabpanel" data-testid="artifact-panel-source">
          <div class="svadmin-artifact-workspace__actions">
            <button
              type="button"
              class="svadmin-artifact-workspace__action-btn"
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
                class="svadmin-artifact-workspace__action-btn"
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
                class="svadmin-artifact-workspace__action-btn"
                data-testid="artifact-download"
                onclick={() => onDownload(selectedArtifact)}
              >
                <Download size={13} aria-hidden="true" />
                <span>Download</span>
              </button>
            {/if}
          </div>
          <pre class="svadmin-artifact-workspace__pre" data-testid="artifact-source-code"><code>{selectedArtifact.source}</code></pre>
        </div>
      {/if}
    </aside>
  {/if}
</section>

<style>
  .svadmin-artifact-workspace { display: grid; grid-template-columns: minmax(0, 1fr) minmax(20rem, 42%); width: 100%; min-height: 0; gap: 0.75rem; }
  .svadmin-artifact-workspace.is-collapsed { grid-template-columns: minmax(0, 1fr); }
  .svadmin-artifact-workspace__chat { position: relative; display: flex; min-width: 0; flex-direction: column; gap: 0.5rem; }
  .svadmin-artifact-workspace__expand { position: absolute; top: 0.5rem; right: 0.5rem; display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.25rem 0.5rem; border: 1px solid var(--border, currentColor); border-radius: 0.375rem; background: var(--card, transparent); color: inherit; font-size: 0.75rem; cursor: pointer; }
  .svadmin-artifact-workspace__studio { display: flex; min-width: 0; flex-direction: column; border: 1px solid var(--border, currentColor); border-radius: 0.5rem; background: var(--card, transparent); overflow: hidden; }
  .svadmin-artifact-workspace__header { display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.625rem; border-bottom: 1px solid var(--border, currentColor); }
  .svadmin-artifact-workspace__heading { display: flex; min-width: 0; flex: 1; align-items: center; gap: 0.375rem; }
  .svadmin-artifact-workspace__title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.8125rem; font-weight: 600; }
  .svadmin-artifact-workspace__kind { padding: 0.0625rem 0.375rem; border-radius: 999px; background: var(--muted, rgba(127, 127, 127, 0.12)); font-size: 0.625rem; color: var(--muted-foreground, inherit); }
  .svadmin-artifact-workspace__versions, .svadmin-artifact-workspace__tabs, .svadmin-artifact-workspace__actions { display: flex; align-items: center; gap: 0.25rem; }
  .svadmin-artifact-workspace__version-btn, .svadmin-artifact-workspace__tab, .svadmin-artifact-workspace__icon-btn, .svadmin-artifact-workspace__action-btn { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.1875rem 0.4375rem; border: 1px solid transparent; border-radius: 0.3125rem; background: transparent; color: var(--muted-foreground, inherit); font-size: 0.6875rem; cursor: pointer; }
  .svadmin-artifact-workspace__version-btn.is-active, .svadmin-artifact-workspace__tab.is-active { border-color: var(--primary, currentColor); background: color-mix(in srgb, var(--primary, currentColor) 12%, transparent); color: var(--foreground, inherit); font-weight: 600; }
  .svadmin-artifact-workspace__icon-btn { padding: 0.25rem; }
  .svadmin-artifact-workspace__tabs { padding: 0.375rem 0.5rem; border-bottom: 1px solid var(--border, currentColor); }
  .svadmin-artifact-workspace__panel { display: flex; min-height: 12rem; flex: 1; flex-direction: column; gap: 0.5rem; padding: 0.625rem; overflow: auto; }
  .svadmin-artifact-workspace__frame { width: 100%; min-height: 16rem; flex: 1; border: 1px solid var(--border, currentColor); border-radius: 0.375rem; background: #fff; }
  .svadmin-artifact-workspace__pre { margin: 0; padding: 0.5rem; border-radius: 0.375rem; background: var(--muted, rgba(127, 127, 127, 0.1)); font-family: ui-monospace, monospace; font-size: 0.6875rem; line-height: 1.5; overflow: auto; white-space: pre-wrap; word-break: break-word; }
  .svadmin-artifact-workspace__diff-summary { display: flex; align-items: center; gap: 0.375rem; }
  .svadmin-artifact-workspace__badge { padding: 0.0625rem 0.375rem; border-radius: 999px; font-family: ui-monospace, monospace; font-size: 0.6875rem; font-weight: 600; }
  .svadmin-artifact-workspace__badge--added { background: color-mix(in srgb, #15803d 16%, transparent); color: #15803d; }
  .svadmin-artifact-workspace__badge--removed { background: color-mix(in srgb, #b91c1c 16%, transparent); color: #b91c1c; }
  .svadmin-artifact-workspace__diff { display: flex; flex-direction: column; border: 1px solid var(--border, currentColor); border-radius: 0.375rem; font-family: ui-monospace, monospace; font-size: 0.6875rem; overflow: auto; }
  .svadmin-artifact-workspace__diff-row { display: flex; gap: 0.375rem; padding: 0.0625rem 0.375rem; white-space: pre-wrap; }
  .svadmin-artifact-workspace__diff-row[data-diff-type='added'] { background: color-mix(in srgb, #15803d 12%, transparent); color: #15803d; }
  .svadmin-artifact-workspace__diff-row[data-diff-type='removed'] { background: color-mix(in srgb, #b91c1c 12%, transparent); color: #b91c1c; }
  .svadmin-artifact-workspace__diff-row[data-diff-type='context'] { color: var(--muted-foreground, inherit); }
  .svadmin-artifact-workspace__diff-marker { width: 0.75rem; flex-shrink: 0; text-align: center; }
  .svadmin-artifact-workspace__diff-text { min-width: 0; flex: 1; }
  .svadmin-artifact-workspace__muted, .svadmin-artifact-workspace__empty { color: var(--muted-foreground, inherit); font-size: 0.75rem; }
  .svadmin-artifact-workspace__empty { padding: 1rem; }
</style>
