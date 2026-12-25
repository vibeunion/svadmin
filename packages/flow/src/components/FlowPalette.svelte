<script lang="ts">
  import { encodeFlowPaletteItem, FLOW_PALETTE_MIME_TYPE } from '../flow-dnd.js';
  import { resolveFlowLabels } from '../flow-i18n.js';
  import type { FlowPaletteItem } from '../types.js';

  type Props = {
    items: FlowPaletteItem[];
    locale?: string | undefined;
    label?: string | undefined;
    class?: string;
    onitemdragstart?: (detail: { template: FlowPaletteItem; event: DragEvent }) => void;
    onitemselect?: (template: FlowPaletteItem) => void;
  };

  let {
    items,
    locale,
    label,
    class: className = '',
    onitemdragstart,
    onitemselect,
  }: Props = $props();

  const resolvedLabel = $derived(label ?? resolveFlowLabels(locale).paletteAriaLabel);

  function startPaletteDrag(event: DragEvent, paletteTemplate: FlowPaletteItem) {
    if (!event.dataTransfer || paletteTemplate.disabled) return;
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData(FLOW_PALETTE_MIME_TYPE, encodeFlowPaletteItem(paletteTemplate));
    onitemdragstart?.({ template: paletteTemplate, event });
  }
</script>

<aside class={['svadmin-flow-palette grid gap-2', className]} aria-label={resolvedLabel}>
  {#each items as paletteTemplate (paletteTemplate.id)}
    <button
      type="button"
      class="svadmin-flow-palette__item grid w-full cursor-grab gap-0.5 rounded-md border border-[var(--svadmin-flow-border,var(--border))] bg-[var(--svadmin-flow-palette-background,var(--card))] px-3 py-2.5 text-start text-[var(--svadmin-flow-palette-foreground,var(--foreground))] hover:enabled:border-[var(--svadmin-flow-accent,var(--primary))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--svadmin-flow-accent,var(--ring))] disabled:cursor-not-allowed disabled:opacity-50"
      draggable={!paletteTemplate.disabled}
      disabled={paletteTemplate.disabled}
      data-flow-template={paletteTemplate.id}
      ondragstart={(event) => startPaletteDrag(event, paletteTemplate)}
      onclick={() => onitemselect?.(paletteTemplate)}
    >
      <span class="svadmin-flow-palette__label font-semibold">{paletteTemplate.label}</span>
      {#if paletteTemplate.description}
        <span class="svadmin-flow-palette__description text-sm text-[var(--svadmin-flow-muted-foreground,var(--muted-foreground))]">{paletteTemplate.description}</span>
      {/if}
    </button>
  {/each}
</aside>
