<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Button } from '@svadmin/ui';
  import {
    buildSurfaceCliCommand,
    copyTextToClipboard,
    triggerTextFileDownload,
    type SurfaceCliActionMode,
    type SurfaceCliInputKind,
    type SurfaceExportBundle,
  } from '../lib/surfaceCodegenExport.js';

  interface Props {
    readonly isZh: boolean;
    readonly testIdPrefix: string;
    readonly bundle: SurfaceExportBundle | null;
    readonly defaultInputKind?: SurfaceCliInputKind;
  }

  let {
    isZh,
    testIdPrefix,
    bundle,
    defaultInputKind = 'dsl',
  }: Props = $props();

  let cliInputKind = $state<SurfaceCliInputKind>('dsl');
  let cliActionMode = $state<SurfaceCliActionMode>('write');
  let copiedState = $state(false);
  let feedbackText = $state('');
  let lastSyncedDefault = '';
  let resetTimer: ReturnType<typeof setTimeout> | undefined;

  $effect.pre(() => {
    if (defaultInputKind !== lastSyncedDefault) {
      lastSyncedDefault = defaultInputKind;
      cliInputKind = defaultInputKind;
    }
  });

  onDestroy(() => {
    if (resetTimer !== undefined) clearTimeout(resetTimer);
  });

  function scheduleFeedbackClear(): void {
    if (resetTimer !== undefined) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      copiedState = false;
    }, 2400);
  }

  const cliCommand = $derived.by(() => {
    if (!bundle) return '';
    return buildSurfaceCliCommand({
      dslFileName: bundle.dslFileName,
      jsonFileName: bundle.jsonFileName,
      blockName: bundle.blockName,
      componentName: bundle.componentName,
      inputKind: cliInputKind,
      actionMode: cliActionMode,
    });
  });

  function handleDownloadDsl(): void {
    if (!bundle) return;
    cliInputKind = 'dsl';
    triggerTextFileDownload(bundle.dslFileName, bundle.dslContent, 'text/plain;charset=utf-8');
    copiedState = false;
    feedbackText = isZh
      ? `已下载 ${bundle.dslFileName}`
      : `Downloaded ${bundle.dslFileName}`;
  }

  function handleDownloadJson(): void {
    if (!bundle) return;
    cliInputKind = 'json';
    triggerTextFileDownload(
      bundle.jsonFileName,
      bundle.jsonContent,
      'application/json;charset=utf-8',
    );
    copiedState = false;
    feedbackText = isZh
      ? `已下载 ${bundle.jsonFileName}`
      : `Downloaded ${bundle.jsonFileName}`;
  }

  async function handleCopyCli(): Promise<void> {
    if (!cliCommand) return;
    await copyTextToClipboard(cliCommand);
    copiedState = true;
    feedbackText = isZh
      ? '已复制 create-svadmin surface 命令'
      : 'Copied create-svadmin surface command';
    scheduleFeedbackClear();
  }
</script>

<div class="codegen-export-dock" data-testid="{testIdPrefix}-codegen-export-bar">
  <div class="codegen-export-actions">
    <div class="codegen-btn-group">
      <Button
        size="sm"
        variant="outline"
        disabled={!bundle}
        onclick={handleDownloadDsl}
        data-testid="{testIdPrefix}-download-dsl-btn"
      >
        {isZh
          ? `下载 ${bundle?.dslFileName ?? '.dsl'}`
          : `Download ${bundle?.dslFileName ?? '.dsl'}`}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={!bundle}
        onclick={handleDownloadJson}
        data-testid="{testIdPrefix}-download-json-btn"
      >
        {isZh
          ? `下载 ${bundle?.jsonFileName ?? '.surface.json'}`
          : `Download ${bundle?.jsonFileName ?? '.surface.json'}`}
      </Button>
    </div>

    <div class="codegen-btn-group" role="group" aria-label={isZh ? 'CLI 参数模式切换' : 'CLI flag mode'}>
      <Button
        size="sm"
        variant={cliInputKind === 'dsl' ? 'default' : 'outline'}
        disabled={!bundle}
        onclick={() => { cliInputKind = 'dsl'; }}
        data-testid="{testIdPrefix}-cli-input-dsl"
      >
        {isZh ? 'CLI 输入: .dsl' : 'Input: .dsl'}
      </Button>
      <Button
        size="sm"
        variant={cliInputKind === 'json' ? 'default' : 'outline'}
        disabled={!bundle}
        onclick={() => { cliInputKind = 'json'; }}
        data-testid="{testIdPrefix}-cli-input-json"
      >
        {isZh ? 'CLI 输入: .surface.json' : 'Input: .surface.json'}
      </Button>
      <Button
        size="sm"
        variant={cliActionMode === 'write' ? 'default' : 'outline'}
        disabled={!bundle}
        onclick={() => { cliActionMode = 'write'; }}
        data-testid="{testIdPrefix}-cli-action-write"
      >
        --write
      </Button>
      <Button
        size="sm"
        variant={cliActionMode === 'diff' ? 'default' : 'outline'}
        disabled={!bundle}
        onclick={() => { cliActionMode = 'diff'; }}
        data-testid="{testIdPrefix}-cli-action-diff"
      >
        --diff
      </Button>
      <Button
        size="sm"
        variant={cliActionMode === 'manifest' ? 'default' : 'outline'}
        disabled={!bundle}
        onclick={() => { cliActionMode = 'manifest'; }}
        data-testid="{testIdPrefix}-cli-action-manifest"
      >
        --export-manifest
      </Button>
    </div>
  </div>

  {#if bundle}
    <div class="codegen-cli-row">
      <code class="codegen-cli-code" data-testid="{testIdPrefix}-cli-command-preview">{cliCommand}</code>
      <Button
        size="sm"
        variant={copiedState ? 'default' : 'outline'}
        onclick={() => void handleCopyCli()}
        data-testid="{testIdPrefix}-copy-cli-btn"
        data-copied={copiedState ? 'true' : 'false'}
      >
        {isZh
          ? (copiedState ? '已复制命令 ✔' : '复制 CLI 命令')
          : (copiedState ? 'Copied CLI ✔' : 'Copy CLI Command')}
      </Button>
    </div>
  {/if}

  {#if feedbackText}
    <p class="codegen-feedback" role="status" aria-live="polite" data-testid="{testIdPrefix}-export-feedback">
      {feedbackText}
    </p>
  {/if}
</div>

<style>
  .codegen-export-dock {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--card);
  }
  .codegen-export-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .codegen-btn-group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }
  .codegen-cli-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .codegen-cli-code {
    flex: 1 1 24rem;
    min-width: 0;
    padding: 0.4375rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--background);
    color: var(--foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.75rem;
    line-height: 1.4;
    overflow-x: auto;
    white-space: nowrap;
  }
  .codegen-feedback {
    margin: 0;
    color: var(--primary);
    font-size: 0.75rem;
    line-height: 1.35;
  }
</style>
