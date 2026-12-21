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
    class="svadmin-copilot-suggest"
    role="listbox"
    aria-label="Copilot commands and mentions"
    data-testid="copilot-suggestion-menu"
  >
    {#each items as item, idx (item.id)}
      <button
        type="button"
        role="option"
        aria-selected={idx === activeIndex}
        class="svadmin-copilot-suggest__item"
        class:svadmin-copilot-suggest__item--active={idx === activeIndex}
        data-testid="copilot-suggestion-option-{item.id}"
        data-suggestion-label={item.label}
        onmousedown={(e) => {
          // Prevent input blur before selection completes
          e.preventDefault();
          onSelect(item);
        }}
      >
        <span class="svadmin-copilot-suggest__label">{item.label}</span>
        <span class="svadmin-copilot-suggest__desc">{item.description}</span>
      </button>
    {/each}
  </div>
{/if}

<style>
  .svadmin-copilot-suggest {
    display: flex;
    flex-direction: column;
    max-height: 11rem;
    overflow-y: auto;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--card);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
    padding: 0.25rem;
    gap: 0.125rem;
  }
  .svadmin-copilot-suggest__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    width: 100%;
    padding: 0.3125rem 0.5rem;
    border: 0;
    border-radius: 0.25rem;
    background: transparent;
    color: var(--foreground);
    font-size: 0.75rem;
    text-align: start;
    cursor: pointer;
  }
  .svadmin-copilot-suggest__item:hover,
  .svadmin-copilot-suggest__item--active {
    background: var(--muted);
    color: var(--primary);
  }
  .svadmin-copilot-suggest__label {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 600;
    flex-shrink: 0;
  }
  .svadmin-copilot-suggest__desc {
    color: var(--muted-foreground);
    font-size: 0.6875rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
