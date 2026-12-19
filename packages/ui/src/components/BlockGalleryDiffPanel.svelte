<script lang="ts">
  import { untrack } from 'svelte';
  import {
    buildSimulatedDiffScenario,
    diffRegistryBlockFiles,
    type BlockDiffScenarioPreset,
    type BlockDiffStatus,
    type BlockRegistryItem,
    type BlockRegistryManifest,
    type MaterialStateSnapshot,
  } from '../block-gallery-registry.js';

  export interface BlockGalleryDiffPanelProps {
    readonly manifest: BlockRegistryManifest;
    readonly block: BlockRegistryItem;
    readonly isZh: boolean;
    readonly localFiles?: Readonly<Record<string, string>>;
    readonly materialState?: MaterialStateSnapshot;
    readonly registrySourceLabel?: string;
  }

  let {
    manifest,
    block,
    isZh,
    localFiles,
    materialState,
    registrySourceLabel,
  }: BlockGalleryDiffPanelProps = $props();

  const hasExternalHostSnapshot = $derived(localFiles !== undefined || materialState !== undefined);

  let activePreset = $state<BlockDiffScenarioPreset | 'host'>('locally-modified');
  let activeFilePath = $state<string>('');
  let editableBuffers = $state<Record<string, string>>({});
  let simulatedMaterialState = $state<MaterialStateSnapshot>({ version: 1, blocks: {} });
  let omitActiveFile = $state(false);

  function loadScenario(targetBlock: BlockRegistryItem, preset: BlockDiffScenarioPreset | 'host'): void {
    if (preset === 'host' && (localFiles !== undefined || materialState !== undefined)) {
      editableBuffers = { ...(localFiles ?? {}) };
      simulatedMaterialState = materialState ?? { version: 1, blocks: {} };
      omitActiveFile = !(targetBlock.files[0]?.path && (localFiles ?? {})[targetBlock.files[0].path] !== undefined);
      return;
    }
    const effectivePreset: BlockDiffScenarioPreset = preset === 'host' ? 'locally-modified' : preset;
    const sim = buildSimulatedDiffScenario(targetBlock, effectivePreset);
    editableBuffers = { ...sim.localFiles };
    simulatedMaterialState = sim.materialState;
    omitActiveFile = effectivePreset === 'not-installed';
  }

  $effect(() => {
    const currentBlock = block;
    const externalProvided = hasExternalHostSnapshot;
    untrack(() => {
      const nextPreset: BlockDiffScenarioPreset | 'host' = externalProvided ? 'host' : activePreset === 'host' ? 'locally-modified' : activePreset;
      activePreset = nextPreset;
      activeFilePath = currentBlock.files[0]?.path ?? '';
      loadScenario(currentBlock, nextPreset);
    });
  });

  const effectiveLocalFiles = $derived.by(() => {
    if (omitActiveFile) {
      const filtered: Record<string, string> = {};
      for (const [k, v] of Object.entries(editableBuffers)) {
        if (k !== activeFilePath) filtered[k] = v;
      }
      return filtered;
    }
    return editableBuffers;
  });

  const diffs = $derived(
    diffRegistryBlockFiles({
      manifest,
      blockName: block.name,
      localFiles: effectiveLocalFiles,
      materialState: simulatedMaterialState,
    }),
  );

  const selectedDiff = $derived(
    diffs.find((d) => d.relativePath === activeFilePath) ?? diffs[0],
  );

  const totalAdded = $derived(diffs.reduce((acc, d) => acc + d.addedLines, 0));
  const totalRemoved = $derived(diffs.reduce((acc, d) => acc + d.removedLines, 0));

  function statusLabel(status: BlockDiffStatus): string {
    if (!isZh) return status;
    switch (status) {
      case 'added':
        return 'added (待新增)';
      case 'unchanged':
        return 'unchanged (无差异)';
      case 'registry-updated':
        return 'registry-updated (可安全升级)';
      case 'locally-modified':
        return 'locally-modified (本地改动受保护)';
      case 'diverged':
        return 'diverged (双端分叉冲突保护)';
    }
  }

  function diffLineKind(line: string): 'header' | 'hunk' | 'add' | 'del' | 'ctx' {
    if (line.startsWith('---') || line.startsWith('+++')) return 'header';
    if (line.startsWith('@@')) return 'hunk';
    if (line.startsWith('+')) return 'add';
    if (line.startsWith('-')) return 'del';
    return 'ctx';
  }

  const diffCliCommand = $derived(
    registrySourceLabel
      ? `bunx @svadmin/create add block ${block.name} --block-registry ${registrySourceLabel} --diff`
      : `bunx @svadmin/create add block ${block.name} --diff`,
  );
</script>

<div class="svadmin-block-diff" data-testid="block-gallery-diff-panel">
  <div class="svadmin-block-diff__toolbar">
    <div class="svadmin-block-diff__scenarios" role="group" aria-label={isZh ? 'Diff 状态预设' : 'Diff scenario presets'}>
      {#if hasExternalHostSnapshot}
        <button
          type="button"
          data-diff-preset="host"
          data-active={activePreset === 'host' ? 'true' : undefined}
          onclick={() => {
            activePreset = 'host';
            loadScenario(block, 'host');
          }}
        >
          {isZh ? '宿主传入快照' : 'Host Snapshot'}
        </button>
      {/if}
      {#each [
        { key: 'not-installed' as const, label: isZh ? '未安装 (added)' : 'Not Installed' },
        { key: 'clean-installed' as const, label: isZh ? '已同步 (unchanged)' : 'Clean Installed' },
        { key: 'locally-modified' as const, label: isZh ? '本地二开 (locally-modified)' : 'Locally Modified' },
        { key: 'registry-updated' as const, label: isZh ? '远程新版 (registry-updated)' : 'Registry Updated' },
        { key: 'diverged' as const, label: isZh ? '双端分叉 (diverged)' : 'Diverged' },
      ] as preset (preset.key)}
        <button
          type="button"
          data-diff-preset={preset.key}
          data-active={activePreset === preset.key ? 'true' : undefined}
          onclick={() => {
            activePreset = preset.key;
            loadScenario(block, preset.key);
          }}
        >
          {preset.label}
        </button>
      {/each}
    </div>

    <div class="svadmin-block-diff__totals" data-testid="block-diff-totals">
      <span class="svadmin-block-diff__add-stat">+{totalAdded}</span>
      <span class="svadmin-block-diff__del-stat">-{totalRemoved}</span>
    </div>
  </div>

  <div class="svadmin-block-diff__cmd">
    <code>{diffCliCommand}</code>
  </div>

  {#if diffs.length > 1}
    <div class="svadmin-block-diff__files" role="tablist">
      {#each diffs as item (item.relativePath)}
        <button
          type="button"
          role="tab"
          aria-selected={selectedDiff?.relativePath === item.relativePath}
          data-diff-file={item.relativePath}
          data-active={selectedDiff?.relativePath === item.relativePath ? 'true' : undefined}
          onclick={() => {
            activeFilePath = item.relativePath;
          }}
        >
          <span>{item.relativePath}</span>
          <em data-status={item.status}>{item.status}</em>
        </button>
      {/each}
    </div>
  {/if}

  {#if selectedDiff}
    <div class="svadmin-block-diff__meta">
      <span
        class="svadmin-block-diff__status"
        data-testid="block-diff-status"
        data-diff-status={selectedDiff.status}
      >
        {statusLabel(selectedDiff.status)}
      </span>
      <span class="svadmin-block-diff__path">{selectedDiff.relativePath}</span>
      <span class="svadmin-block-diff__sha" title={selectedDiff.registrySha256}>
        Registry SHA-256: <code>{selectedDiff.registrySha256.slice(0, 12)}…</code>
      </span>
      {#if selectedDiff.localSha256}
        <span class="svadmin-block-diff__sha" title={selectedDiff.localSha256}>
          Local SHA-256: <code>{selectedDiff.localSha256.slice(0, 12)}…</code>
        </span>
      {/if}
    </div>

    <div class="svadmin-block-diff__split">
      <div class="svadmin-block-diff__editor-pane">
        <div class="svadmin-block-diff__pane-head">
          <strong>{isZh ? '本地工作区文件缓冲区 (实时编辑触发 LCS Diff)' : 'Local Workspace Buffer (Live LCS Diff)'}</strong>
          <label class="svadmin-block-diff__missing-toggle">
            <input
              type="checkbox"
              checked={omitActiveFile}
              onchange={(e) => {
                const checked = (e.currentTarget as HTMLInputElement).checked;
                omitActiveFile = checked;
                if (!checked && editableBuffers[selectedDiff.relativePath] === undefined) {
                  const regFile = block.files.find((f) => f.path === selectedDiff.relativePath);
                  editableBuffers = {
                    ...editableBuffers,
                    [selectedDiff.relativePath]: regFile?.content ?? '',
                  };
                }
              }}
            />
            <span>{isZh ? '模拟本地文件不存在' : 'Simulate file missing'}</span>
          </label>
        </div>
        <textarea
          class="svadmin-block-diff__textarea"
          data-testid="block-diff-local-editor"
          spellcheck="false"
          disabled={omitActiveFile}
          value={omitActiveFile ? '' : (editableBuffers[selectedDiff.relativePath] ?? '')}
          placeholder={isZh ? '本地尚未创建该文件（状态为 added）' : 'File does not exist locally (status: added)'}
          oninput={(e) => {
            const val = (e.currentTarget as HTMLTextAreaElement).value;
            omitActiveFile = false;
            editableBuffers = {
              ...editableBuffers,
              [selectedDiff.relativePath]: val,
            };
          }}
        ></textarea>
      </div>

      <div class="svadmin-block-diff__patch-pane">
        <div class="svadmin-block-diff__pane-head">
          <strong>{isZh ? 'Unified Diff 补丁输出 (--diff)' : 'Unified Diff Patch Output (--diff)'}</strong>
          <span>+{selectedDiff.addedLines} / -{selectedDiff.removedLines}</span>
        </div>
        {#if selectedDiff.unifiedDiff.length === 0}
          <div class="svadmin-block-diff__clean" data-testid="block-diff-clean">
            {isZh
              ? '✔ 本地文件 SHA-256 与远程注册表完全一致，无需变更。'
              : '✔ Local file SHA-256 matches registry target verbatim; zero diff hunks.'}
          </div>
        {:else}
          <pre class="svadmin-block-diff__pre" data-testid="block-diff-unified">{#each selectedDiff.unifiedDiff.trimEnd().split('\n') as line, idx (idx)}<span class="svadmin-block-diff__line" data-kind={diffLineKind(line)}>{line}
</span>{/each}</pre>
        {/if}
      </div>
    </div>
  {/if}
</div>

<style>
  .svadmin-block-diff {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }
  .svadmin-block-diff__toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .svadmin-block-diff__scenarios,
  .svadmin-block-diff__files {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
  }
  .svadmin-block-diff__scenarios button,
  .svadmin-block-diff__files button {
    height: 1.75rem;
    padding: 0 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    color: var(--muted-foreground);
    font-size: 0.6875rem;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  .svadmin-block-diff__scenarios button[data-active='true'],
  .svadmin-block-diff__files button[data-active='true'] {
    border-color: var(--primary);
    background: var(--accent);
    color: var(--primary);
    font-weight: 600;
  }
  .svadmin-block-diff__files em {
    font-style: normal;
    padding: 0.05rem 0.3rem;
    border-radius: 0.25rem;
    background: var(--muted);
    font-size: 0.625rem;
  }
  .svadmin-block-diff__totals {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.75rem;
    font-weight: 600;
  }
  .svadmin-block-diff__add-stat { color: var(--primary); }
  .svadmin-block-diff__del-stat { color: var(--destructive); }
  .svadmin-block-diff__cmd {
    padding: 0.375rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    font-size: 0.6875rem;
    color: var(--muted-foreground);
    overflow-x: auto;
  }
  .svadmin-block-diff__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.625rem;
    font-size: 0.6875rem;
    color: var(--muted-foreground);
  }
  .svadmin-block-diff__status {
    padding: 0.125rem 0.5rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--background);
    color: var(--foreground);
    font-weight: 600;
  }
  .svadmin-block-diff__status[data-diff-status='locally-modified'],
  .svadmin-block-diff__status[data-diff-status='diverged'] {
    border-color: var(--destructive);
    color: var(--destructive);
  }
  .svadmin-block-diff__status[data-diff-status='added'],
  .svadmin-block-diff__status[data-diff-status='registry-updated'] {
    border-color: var(--primary);
    color: var(--primary);
  }
  .svadmin-block-diff__path {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: var(--foreground);
  }
  .svadmin-block-diff__split {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    gap: 0.625rem;
  }
  @media (max-width: 960px) {
    .svadmin-block-diff__split { grid-template-columns: 1fr; }
  }
  .svadmin-block-diff__editor-pane,
  .svadmin-block-diff__patch-pane {
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--card);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .svadmin-block-diff__pane-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.45rem 0.625rem;
    border-bottom: 1px solid var(--border);
    background: var(--background);
    font-size: 0.6875rem;
  }
  .svadmin-block-diff__missing-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    color: var(--muted-foreground);
    cursor: pointer;
  }
  .svadmin-block-diff__textarea {
    width: 100%;
    min-height: 13rem;
    padding: 0.625rem;
    border: 0;
    resize: vertical;
    background: var(--card);
    color: var(--foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    line-height: 1.45;
  }
  .svadmin-block-diff__clean {
    padding: 1.5rem 0.75rem;
    text-align: center;
    color: var(--muted-foreground);
    font-size: 0.75rem;
  }
  .svadmin-block-diff__pre {
    margin: 0;
    padding: 0.625rem;
    max-height: 16rem;
    overflow: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    line-height: 1.45;
    background: var(--card);
  }
  .svadmin-block-diff__line {
    display: block;
    padding: 0 0.25rem;
    border-radius: 0.125rem;
    white-space: pre;
  }
  .svadmin-block-diff__line[data-kind='header'] {
    color: var(--muted-foreground);
    font-weight: 600;
  }
  .svadmin-block-diff__line[data-kind='hunk'] {
    color: var(--primary);
    background: var(--muted);
  }
  .svadmin-block-diff__line[data-kind='add'] {
    color: var(--primary);
    background: var(--accent);
  }
  .svadmin-block-diff__line[data-kind='del'] {
    color: var(--destructive);
    text-decoration: none;
  }
</style>
