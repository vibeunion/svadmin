<script module lang="ts">
  export interface CopilotReferenceItem {
    readonly id: string;
    readonly title: string;
    readonly kind?: 'quote' | 'record' | 'file' | 'metric';
    readonly snippet?: string;
    readonly closable?: boolean;
  }
</script>

<script lang="ts">
  import { ChevronDown, ChevronUp, FileText, Quote, X } from '@lucide/svelte';
  import type { CopilotTurnAttachment } from './CopilotTurnItem.svelte';
  import { extractClipboardFiles } from '../copilot-rich-ux.js';
  import { applyCitationBadgeActiveState, createSourcesAnchorController, findCitationKeyFromEvent } from '../sources-anchor-sync.js';

  interface Props {
    open?: boolean;
    references?: readonly CopilotReferenceItem[];
    attachments?: readonly CopilotTurnAttachment[];
    currentResource?: string | undefined;
    selectedRecordId?: string | number | undefined;
    onRemoveReference?: ((id: string) => void) | undefined;
    onRemoveAttachment?: ((id: string) => void) | undefined;
    onIngestFiles?: ((files: File[]) => void) | undefined;
    activeKey?: string | undefined;
    onActiveKeyChange?: ((key: string | undefined) => void) | undefined;
  }

  let {
    open = $bindable(true),
    references = [],
    attachments = [],
    currentResource,
    selectedRecordId,
    onRemoveReference,
    onRemoveAttachment,
    onIngestFiles,
    activeKey = $bindable<string | undefined>(undefined),
    onActiveKeyChange,
  }: Props = $props();

  const citationController = createSourcesAnchorController({
    get sources() { return references.map((ref) => ({ id: ref.id, title: ref.title })); },
    initialActiveKey: activeKey,
    onActiveKeyChange(nextKey) {
      activeKey = nextKey;
      onActiveKeyChange?.(nextKey);
    },
  });

  $effect(() => {
    const propKey = activeKey;
    if (citationController.getActiveKey() !== propKey) citationController.setActiveKey(propKey, { silent: true });
    if (typeof document !== 'undefined') applyCitationBadgeActiveState(document, citationController, propKey);
  });

  function selectReference(id: string): void {
    citationController.setActiveKey(id);
  }

  function handleDocumentCitationClick(event: MouseEvent): void {
    const citationKey = findCitationKeyFromEvent(event);
    if (!citationKey) return;
    const resolved = citationController.selectByCitation(citationKey);
    if (resolved !== undefined) open = true;
  }

  let dropHover = $state(false);
  const totalCount = $derived(
    references.length + attachments.length + (selectedRecordId !== undefined ? 1 : 0),
  );
  const hasVisibleDrawer = $derived(totalCount > 0 || dropHover);
</script>

<svelte:document onclick={handleDocumentCitationClick} />

{#if hasVisibleDrawer}
  <section
    class="svadmin-copilot-ref-drawer"
    class:is-drop-hover={dropHover}
    data-testid="copilot-reference-drawer"
    data-open={open ? 'true' : 'false'}
    aria-label="Composer context references"
    ondragover={(e) => { e.preventDefault(); dropHover = true; }}
    ondragleave={() => { dropHover = false; }}
    ondrop={(e) => {
      e.preventDefault();
      dropHover = false;
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (files.length > 0) onIngestFiles?.(files);
    }}
    onpaste={(e) => {
      const files = extractClipboardFiles(e.clipboardData);
      if (files.length > 0) {
        e.preventDefault();
        onIngestFiles?.(files);
      }
    }}
  >
    <div class="svadmin-copilot-ref-drawer__bar">
      <button
        type="button"
        class="svadmin-copilot-ref-drawer__toggle"
        aria-expanded={open}
        data-testid="copilot-reference-toggle"
        onclick={() => { open = !open; }}
      >
        <Quote size={12} aria-hidden="true" />
        <span>Context &amp; References ({totalCount})</span>
        {#if open}
          <ChevronDown size={12} aria-hidden="true" />
        {:else}
          <ChevronUp size={12} aria-hidden="true" />
        {/if}
      </button>
    </div>

    {#if open}
      <div class="svadmin-copilot-ref-drawer__body" data-testid="copilot-reference-body">
        {#if selectedRecordId !== undefined}
          <div class="svadmin-copilot-ref-pill" data-reference-record={String(selectedRecordId)}>
            <FileText size={11} aria-hidden="true" />
            <span class="svadmin-copilot-ref-pill__title">
              {currentResource ?? 'Record'}#{selectedRecordId}
            </span>
          </div>
        {/if}

        {#each references as ref (ref.id)}
          <div class="svadmin-copilot-ref-pill" class:is-active={activeKey === ref.id} role="button" tabindex="0" data-copilot-reference={ref.id} data-source-key={ref.id} data-source-active={activeKey === ref.id ? 'true' : undefined} title={ref.snippet} onmouseenter={() => selectReference(ref.id)} onfocusin={() => selectReference(ref.id)} onclick={() => selectReference(ref.id)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectReference(ref.id); } }}>
            <Quote size={11} aria-hidden="true" />
            <span class="svadmin-copilot-ref-pill__title">{ref.title}</span>
            {#if ref.closable !== false && onRemoveReference}
              <button
                type="button"
                class="svadmin-copilot-ref-pill__close"
                aria-label="Remove reference {ref.title}"
                onclick={() => onRemoveReference(ref.id)}
              >
                <X size={11} aria-hidden="true" />
              </button>
            {/if}
          </div>
        {/each}

        {#each attachments as att (att.id)}
          <div class="svadmin-copilot-ref-pill" data-copilot-attachment={att.name}>
            {#if att.imageDataUrl}
              <img src={att.imageDataUrl} alt={att.name} class="svadmin-copilot-ref-pill__thumb" />
            {:else}
              <FileText size={11} aria-hidden="true" />
            {/if}
            <span class="svadmin-copilot-ref-pill__title">{att.name}</span>
            {#if onRemoveAttachment}
              <button
                type="button"
                class="svadmin-copilot-ref-pill__close"
                aria-label="Remove {att.name}"
                onclick={() => onRemoveAttachment(att.id)}
              >
                <X size={11} aria-hidden="true" />
              </button>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<style>
  .svadmin-copilot-ref-drawer {
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--muted);
    overflow: hidden;
    font-size: 0.6875rem;
  }
  .svadmin-copilot-ref-drawer.is-drop-hover {
    border-color: var(--primary);
    box-shadow: 0 0 0 1px var(--primary);
  }
  .svadmin-copilot-ref-drawer__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.25rem 0.5rem;
  }
  .svadmin-copilot-ref-drawer__toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--muted-foreground);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    text-align: start;
  }
  .svadmin-copilot-ref-drawer__toggle:hover { color: var(--foreground); }
  .svadmin-copilot-ref-drawer__body {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    padding: 0.25rem 0.5rem 0.4rem;
    border-top: 1px solid var(--border);
    background: var(--card);
  }
  .svadmin-copilot-ref-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    max-width: 12rem;
    padding: 0.125rem 0.4rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--muted);
    color: var(--foreground);
  }
  .svadmin-copilot-ref-pill.is-active { border-color: var(--primary); background: color-mix(in srgb, var(--primary) 12%, transparent); }
  .svadmin-copilot-ref-pill__title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .svadmin-copilot-ref-pill__thumb {
    width: 1rem;
    height: 1rem;
    object-fit: cover;
    border-radius: 0.1875rem;
  }
  .svadmin-copilot-ref-pill__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
  }
  .svadmin-copilot-ref-pill__close:hover { color: var(--destructive); }
</style>
