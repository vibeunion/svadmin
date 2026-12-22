<script module lang="ts">
  export interface CopilotPromptPlaybookItem {
    readonly key: string;
    readonly label: string;
    readonly prompt: string;
    readonly description?: string;
    readonly disabled?: boolean;
  }

  export interface CopilotPromptGroup {
    readonly key: string;
    readonly label: string;
    readonly badge?: string;
    readonly children: readonly CopilotPromptPlaybookItem[];
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';

  interface Props {
    readonly groups: readonly CopilotPromptGroup[];
    readonly disabled?: boolean;
    readonly onSelectPrompt: (item: CopilotPromptPlaybookItem) => void;
  }

  let { groups = [], disabled = false, onSelectPrompt }: Props = $props();

  let selectedGroupKey = $state<string>(untrack(() => groups[0]?.key ?? ''));
  const activeGroup = $derived(
    groups.find((g) => g.key === selectedGroupKey) ?? groups[0],
  );
</script>

{#if groups.length > 0}
  <section
    class="svadmin-copilot-playbook"
    data-testid="copilot-prompt-playbook"
    aria-label="Prompt playbooks"
  >
    {#if groups.length > 1}
      <div class="svadmin-copilot-playbook__tabs" role="tablist">
        {#each groups as grp (grp.key)}
          {@const isActive = activeGroup?.key === grp.key}
          <button
            type="button"
            role="tab"
            aria-selected={isActive}
            data-playbook-group={grp.key}
            class="svadmin-copilot-playbook__tab"
            class:is-active={isActive}
            onclick={() => { selectedGroupKey = grp.key; }}
          >
            <span>{grp.label}</span>
            {#if grp.badge}
              <span class="svadmin-copilot-playbook__badge">{grp.badge}</span>
            {/if}
          </button>
        {/each}
      </div>
    {/if}

    {#if activeGroup}
      <div class="svadmin-copilot-playbook__items" role="group" aria-label={activeGroup.label}>
        {#each activeGroup.children as item (item.key)}
          <button
            type="button"
            class="svadmin-copilot-playbook__card"
            data-playbook-item={item.key}
            disabled={disabled || item.disabled}
            onclick={() => onSelectPrompt(item)}
          >
            <span class="svadmin-copilot-playbook__item-title">{item.label}</span>
            {#if item.description}
              <span class="svadmin-copilot-playbook__item-desc">{item.description}</span>
            {/if}
          </button>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<style>
  .svadmin-copilot-playbook {
    margin-bottom: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }
  .svadmin-copilot-playbook__tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .svadmin-copilot-playbook__tab {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.1875rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--muted);
    color: var(--muted-foreground);
    font-size: 0.6875rem;
    font-weight: 500;
    cursor: pointer;
  }
  .svadmin-copilot-playbook__tab.is-active {
    border-color: var(--primary);
    background: var(--card);
    color: var(--primary);
  }
  .svadmin-copilot-playbook__badge {
    padding: 0 0.25rem;
    border-radius: 999px;
    background: var(--background);
    font-size: 0.625rem;
  }
  .svadmin-copilot-playbook__items {
    display: grid;
    gap: 0.35rem;
  }
  .svadmin-copilot-playbook__card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.125rem;
    padding: 0.4rem 0.55rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--card);
    color: var(--foreground);
    text-align: start;
    cursor: pointer;
  }
  .svadmin-copilot-playbook__card:hover:not(:disabled) {
    border-color: var(--primary);
  }
  .svadmin-copilot-playbook__card:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .svadmin-copilot-playbook__item-title {
    font-size: 0.75rem;
    font-weight: 600;
  }
  .svadmin-copilot-playbook__item-desc {
    font-size: 0.6875rem;
    color: var(--muted-foreground);
  }
</style>
