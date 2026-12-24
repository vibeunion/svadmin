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

<div class="svadmin-block-json-drawer flex flex-col gap-2 rounded-lg border border-border bg-background p-3" data-testid="block-gallery-json-drawer">
  <div class="svadmin-block-json-drawer__head flex flex-wrap items-center justify-between gap-2 text-xs">
    <strong>
      {isZh
        ? '静态 svadmin-block-registry/v1 JSON 清单实时注入'
        : 'Live Static svadmin-block-registry/v1 JSON Manifest Loader'}
    </strong>
    <div class="svadmin-block-json-drawer__actions flex gap-1.5 [&_button]:h-7 [&_button]:cursor-pointer [&_button]:rounded-md [&_button]:border [&_button]:border-primary [&_button]:bg-accent [&_button]:px-2.5 [&_button]:text-xs [&_button]:font-semibold [&_button]:text-primary">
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
    class="svadmin-block-json-drawer__input min-h-36 w-full rounded-md border border-border bg-card p-2 font-mono text-[0.6875rem] text-foreground"
    data-testid="block-gallery-json-input"
    spellcheck="false"
    bind:value={jsonDraft}
  ></textarea>
  {#if jsonDraftError}
    <p class="svadmin-block-json-drawer__err m-0 text-xs text-destructive" data-testid="block-gallery-json-error">
      {jsonDraftError}
    </p>
  {/if}
</div>
