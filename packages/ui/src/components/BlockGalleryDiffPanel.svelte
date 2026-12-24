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

<div class="svadmin-block-diff flex w-full flex-col gap-2.5" data-testid="block-gallery-diff-panel">
  <div class="svadmin-block-diff__toolbar flex flex-wrap items-center justify-between gap-2">
    <div class="svadmin-block-diff__scenarios flex flex-wrap gap-1.5" role="group" aria-label={isZh ? 'Diff 状态预设' : 'Diff scenario presets'}>
      {#if hasExternalHostSnapshot}
        <button
          type="button"
          class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2 text-[0.6875rem] text-muted-foreground data-[active=true]:border-primary data-[active=true]:bg-accent data-[active=true]:font-semibold data-[active=true]:text-primary"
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
          class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2 text-[0.6875rem] text-muted-foreground data-[active=true]:border-primary data-[active=true]:bg-accent data-[active=true]:font-semibold data-[active=true]:text-primary"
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

    <div class="svadmin-block-diff__totals inline-flex items-center gap-2 font-mono text-xs font-semibold" data-testid="block-diff-totals">
      <span class="svadmin-block-diff__add-stat text-primary">+{totalAdded}</span>
      <span class="svadmin-block-diff__del-stat text-destructive">-{totalRemoved}</span>
    </div>
  </div>

  <div class="svadmin-block-diff__cmd overflow-x-auto rounded-md border border-border bg-background px-2.5 py-1.5 text-[0.6875rem] text-muted-foreground">
    <code>{diffCliCommand}</code>
  </div>

  {#if diffs.length > 1}
    <div class="svadmin-block-diff__files flex flex-wrap gap-1.5" role="tablist">
      {#each diffs as item (item.relativePath)}
        <button
          type="button"
          role="tab"
          class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2 text-[0.6875rem] text-muted-foreground data-[active=true]:border-primary data-[active=true]:bg-accent data-[active=true]:font-semibold data-[active=true]:text-primary"
          aria-selected={selectedDiff?.relativePath === item.relativePath}
          data-diff-file={item.relativePath}
          data-active={selectedDiff?.relativePath === item.relativePath ? 'true' : undefined}
          onclick={() => {
            activeFilePath = item.relativePath;
          }}
        >
          <span>{item.relativePath}</span>
          <em class="rounded bg-muted px-1 py-0.5 text-[0.625rem] not-italic" data-status={item.status}>{item.status}</em>
        </button>
      {/each}
    </div>
  {/if}

  {#if selectedDiff}
    <div class="svadmin-block-diff__meta flex flex-wrap items-center gap-2.5 text-[0.6875rem] text-muted-foreground">
      <span
        class="svadmin-block-diff__status rounded-full border border-border bg-background px-2 py-0.5 font-semibold text-foreground data-[diff-status=added]:border-primary data-[diff-status=added]:text-primary data-[diff-status=diverged]:border-destructive data-[diff-status=diverged]:text-destructive data-[diff-status=locally-modified]:border-destructive data-[diff-status=locally-modified]:text-destructive data-[diff-status=registry-updated]:border-primary data-[diff-status=registry-updated]:text-primary"
        data-testid="block-diff-status"
        data-diff-status={selectedDiff.status}
      >
        {statusLabel(selectedDiff.status)}
      </span>
      <span class="svadmin-block-diff__path font-mono text-foreground">{selectedDiff.relativePath}</span>
      <span class="svadmin-block-diff__sha" title={selectedDiff.registrySha256}>
        Registry SHA-256: <code>{selectedDiff.registrySha256.slice(0, 12)}…</code>
      </span>
      {#if selectedDiff.localSha256}
        <span class="svadmin-block-diff__sha" title={selectedDiff.localSha256}>
          Local SHA-256: <code>{selectedDiff.localSha256.slice(0, 12)}…</code>
        </span>
      {/if}
    </div>

    <div class="svadmin-block-diff__split grid grid-cols-1 gap-2.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div class="svadmin-block-diff__editor-pane flex flex-col overflow-hidden rounded-lg border border-border bg-card">
        <div class="svadmin-block-diff__pane-head flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-2.5 py-1.5 text-[0.6875rem]">
          <strong>{isZh ? '本地工作区文件缓冲区 (实时编辑触发 LCS Diff)' : 'Local Workspace Buffer (Live LCS Diff)'}</strong>
          <label class="svadmin-block-diff__missing-toggle inline-flex cursor-pointer items-center gap-1 text-muted-foreground">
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
          class="svadmin-block-diff__textarea min-h-52 w-full resize-y border-0 bg-card p-2.5 font-mono text-[0.6875rem] leading-[1.45] text-foreground"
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

      <div class="svadmin-block-diff__patch-pane flex flex-col overflow-hidden rounded-lg border border-border bg-card">
        <div class="svadmin-block-diff__pane-head flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-2.5 py-1.5 text-[0.6875rem]">
          <strong>{isZh ? 'Unified Diff 补丁输出 (--diff)' : 'Unified Diff Patch Output (--diff)'}</strong>
          <span>+{selectedDiff.addedLines} / -{selectedDiff.removedLines}</span>
        </div>
        {#if selectedDiff.unifiedDiff.length === 0}
          <div class="svadmin-block-diff__clean px-3 py-6 text-center text-xs text-muted-foreground" data-testid="block-diff-clean">
            {isZh
              ? '✔ 本地文件 SHA-256 与远程注册表完全一致，无需变更。'
              : '✔ Local file SHA-256 matches registry target verbatim; zero diff hunks.'}
          </div>
        {:else}
          <pre class="svadmin-block-diff__pre m-0 max-h-64 overflow-auto bg-card p-2.5 font-mono text-[0.6875rem] leading-[1.45]" data-testid="block-diff-unified">{#each selectedDiff.unifiedDiff.trimEnd().split('\n') as line, idx (idx)}<span class="svadmin-block-diff__line block rounded-xs px-1 whitespace-pre data-[kind=add]:bg-accent data-[kind=add]:text-primary data-[kind=del]:text-destructive data-[kind=del]:no-underline data-[kind=header]:font-semibold data-[kind=header]:text-muted-foreground data-[kind=hunk]:bg-muted data-[kind=hunk]:text-primary" data-kind={diffLineKind(line)}>{line}
</span>{/each}</pre>
        {/if}
      </div>
    </div>
  {/if}
</div>
