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
    class="svadmin-copilot-ref-drawer overflow-hidden rounded-[4px] border bg-[var(--svadmin-fill-2,var(--muted))] text-[11px] {dropHover ? 'is-drop-hover border-primary ring-1 ring-primary' : 'border-border'}"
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
    <div class="svadmin-copilot-ref-drawer__bar flex items-center justify-between px-2 py-1">
      <button
        type="button"
        class="svadmin-copilot-ref-drawer__toggle inline-flex w-full cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-start font-semibold text-muted-foreground hover:text-foreground"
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
      <div class="svadmin-copilot-ref-drawer__body flex flex-wrap gap-1.5 border-t border-border bg-card px-2 pt-1 pb-1.5" data-testid="copilot-reference-body">
        {#if selectedRecordId !== undefined}
          <div class="svadmin-copilot-ref-pill inline-flex max-w-48 items-center gap-1 rounded-full border px-2 py-0.5 text-foreground border-border bg-[var(--svadmin-fill-2,var(--muted))]" data-reference-record={String(selectedRecordId)}>
            <FileText size={11} aria-hidden="true" />
            <span class="svadmin-copilot-ref-pill__title truncate">
              {currentResource ?? 'Record'}#{selectedRecordId}
            </span>
          </div>
        {/if}

        {#each references as ref (ref.id)}
          <div class="svadmin-copilot-ref-pill inline-flex max-w-48 items-center gap-1 rounded-full border px-2 py-0.5 text-foreground {activeKey === ref.id ? 'is-active border-primary bg-primary/12' : 'border-border bg-[var(--svadmin-fill-2,var(--muted))]'}" role="button" tabindex="0" data-copilot-reference={ref.id} data-source-key={ref.id} data-source-active={activeKey === ref.id ? 'true' : undefined} title={ref.snippet} onmouseenter={() => selectReference(ref.id)} onfocusin={() => selectReference(ref.id)} onclick={() => selectReference(ref.id)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectReference(ref.id); } }}>
            <Quote size={11} aria-hidden="true" />
            <span class="svadmin-copilot-ref-pill__title truncate">{ref.title}</span>
            {#if ref.closable !== false && onRemoveReference}
              <button
                type="button"
                class="svadmin-copilot-ref-pill__close inline-flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-muted-foreground hover:text-destructive"
                aria-label="Remove reference {ref.title}"
                onclick={() => onRemoveReference(ref.id)}
              >
                <X size={11} aria-hidden="true" />
              </button>
            {/if}
          </div>
        {/each}

        {#each attachments as att (att.id)}
          <div class="svadmin-copilot-ref-pill inline-flex max-w-48 items-center gap-1 rounded-full border px-2 py-0.5 text-foreground border-border bg-[var(--svadmin-fill-2,var(--muted))]" data-copilot-attachment={att.name}>
            {#if att.imageDataUrl}
              <img src={att.imageDataUrl} alt={att.name} class="svadmin-copilot-ref-pill__thumb size-4 rounded-[2px] object-cover" />
            {:else}
              <FileText size={11} aria-hidden="true" />
            {/if}
            <span class="svadmin-copilot-ref-pill__title truncate">{att.name}</span>
            {#if onRemoveAttachment}
              <button
                type="button"
                class="svadmin-copilot-ref-pill__close inline-flex cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-muted-foreground hover:text-destructive"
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
