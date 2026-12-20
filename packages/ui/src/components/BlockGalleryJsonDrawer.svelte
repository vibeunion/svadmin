<script lang="ts">
  import {
    parseBlockRegistryManifest,
    type BlockRegistryManifest,
  } from '../block-gallery-registry.js';

  export interface BlockGalleryJsonDrawerProps {
    readonly initialJson: string;
    readonly hasCustomOverride: boolean;
    readonly isZh: boolean;
    readonly onApply: (manifest: BlockRegistryManifest) => void;
    readonly onReset: () => void;
  }

  let {
    initialJson,
    hasCustomOverride,
    isZh,
    onApply,
    onReset,
  }: BlockGalleryJsonDrawerProps = $props();

  let jsonDraft = $state('');
  let jsonDraftError = $state<string | null>(null);

  $effect(() => {
    jsonDraft = initialJson;
    jsonDraftError = null;
  });

  function applyCustomJsonManifest(): void {
    jsonDraftError = null;
    try {
      const parsed = parseBlockRegistryManifest(jsonDraft);
      onApply(parsed);
    } catch (err) {
      jsonDraftError = err instanceof Error ? err.message : String(err);
    }
  }
</script>

<div class="svadmin-block-json-drawer" data-testid="block-gallery-json-drawer">
  <div class="svadmin-block-json-drawer__head">
    <strong>
      {isZh
        ? '静态 svadmin-block-registry/v1 JSON 清单实时注入'
        : 'Live Static svadmin-block-registry/v1 JSON Manifest Loader'}
    </strong>
    <div class="svadmin-block-json-drawer__actions">
      {#if hasCustomOverride}
        <button type="button" onclick={onReset}>
          {isZh ? '恢复默认清单源' : 'Reset Source'}
        </button>
      {/if}
      <button
        type="button"
        data-testid="block-gallery-json-apply"
        onclick={applyCustomJsonManifest}
      >
        {isZh ? '校验 Schema 并渲染物料' : 'Validate & Render Manifest'}
      </button>
    </div>
  </div>
  <textarea
    class="svadmin-block-json-drawer__input"
    data-testid="block-gallery-json-input"
    spellcheck="false"
    bind:value={jsonDraft}
  ></textarea>
  {#if jsonDraftError}
    <p class="svadmin-block-json-drawer__err" data-testid="block-gallery-json-error">
      {jsonDraftError}
    </p>
  {/if}
</div>

<style>
  .svadmin-block-json-drawer {
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--background);
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .svadmin-block-json-drawer__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.75rem;
  }
  .svadmin-block-json-drawer__actions { display: flex; gap: 0.375rem; }
  .svadmin-block-json-drawer__actions button {
    height: 1.75rem;
    padding: 0 0.625rem;
    border: 1px solid var(--primary);
    border-radius: 0.375rem;
    background: var(--accent);
    color: var(--primary);
    font-size: 0.75rem;
    font-weight: 600;
    cursor: pointer;
  }
  .svadmin-block-json-drawer__input {
    width: 100%;
    min-height: 9rem;
    padding: 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--card);
    color: var(--foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
  }
  .svadmin-block-json-drawer__err { margin: 0; color: var(--destructive); font-size: 0.75rem; }
</style>
