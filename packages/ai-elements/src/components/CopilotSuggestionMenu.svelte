<script lang="ts">
  import type { CopilotSuggestionItem } from '../copilot-rich-ux.js';

  interface Props {
    readonly items: readonly CopilotSuggestionItem[];
    readonly activeIndex?: number;
    readonly onSelect: (item: CopilotSuggestionItem) => void;
  }

  let { items, activeIndex = 0, onSelect }: Props = $props();
</script>

{#if items.length > 0}
  <div
    class="svadmin-copilot-suggest flex max-h-44 flex-col gap-0.5 overflow-y-auto rounded-[4px] border border-border bg-card p-1 shadow-md"
    role="listbox"
    aria-label="Copilot commands and mentions"
    data-testid="copilot-suggestion-menu"
  >
    {#each items as item, idx (item.id)}
      <button
        type="button"
        role="option"
        aria-selected={idx === activeIndex}
        class="svadmin-copilot-suggest__item flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border-0 px-2 py-1.5 text-start text-xs transition-colors {idx === activeIndex ? 'svadmin-copilot-suggest__item--active bg-[var(--svadmin-fill-2,var(--muted))] text-primary' : 'bg-transparent text-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-primary'}"
        data-testid="copilot-suggestion-option-{item.id}"
        data-suggestion-label={item.label}
        onmousedown={(e) => {
          // Prevent input blur before selection completes
          e.preventDefault();
          onSelect(item);
        }}
      >
        <span class="svadmin-copilot-suggest__label shrink-0 font-mono font-semibold">{item.label}</span>
        <span class="svadmin-copilot-suggest__desc truncate text-[11px] text-muted-foreground">{item.description}</span>
      </button>
    {/each}
  </div>
{/if}
