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

<aside class={['svadmin-flow-palette', className]} aria-label={resolvedLabel}>
  {#each items as paletteTemplate (paletteTemplate.id)}
    <button
      type="button"
      class="svadmin-flow-palette__item"
      draggable={!paletteTemplate.disabled}
      disabled={paletteTemplate.disabled}
      data-flow-template={paletteTemplate.id}
      ondragstart={(event) => startPaletteDrag(event, paletteTemplate)}
      onclick={() => onitemselect?.(paletteTemplate)}
    >
      <span class="svadmin-flow-palette__label">{paletteTemplate.label}</span>
      {#if paletteTemplate.description}
        <span class="svadmin-flow-palette__description">{paletteTemplate.description}</span>
      {/if}
    </button>
  {/each}
</aside>
