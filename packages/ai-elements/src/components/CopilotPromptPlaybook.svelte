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
    class="svadmin-copilot-playbook mb-3 flex flex-col gap-1.5"
    data-testid="copilot-prompt-playbook"
    aria-label="Prompt playbooks"
  >
    {#if groups.length > 1}
      <div class="svadmin-copilot-playbook__tabs flex flex-wrap gap-1" role="tablist">
        {#each groups as grp (grp.key)}
          {@const isActive = activeGroup?.key === grp.key}
          <button
            type="button"
            role="tab"
            aria-selected={isActive}
            data-playbook-group={grp.key}
            class="svadmin-copilot-playbook__tab inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors {isActive ? 'is-active border-primary bg-card text-primary' : 'border-border bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground'}"
            onclick={() => { selectedGroupKey = grp.key; }}
          >
            <span>{grp.label}</span>
            {#if grp.badge}
              <span class="svadmin-copilot-playbook__badge rounded-full bg-background px-1 text-[10px]">{grp.badge}</span>
            {/if}
          </button>
        {/each}
      </div>
    {/if}

    {#if activeGroup}
      <div class="svadmin-copilot-playbook__items grid gap-1.5" role="group" aria-label={activeGroup.label}>
        {#each activeGroup.children as item (item.key)}
          <button
            type="button"
            class="svadmin-copilot-playbook__card flex cursor-pointer flex-col items-start gap-0.5 rounded-[4px] border border-border bg-card px-2.5 py-1.5 text-start text-foreground transition-colors hover:enabled:border-primary disabled:cursor-not-allowed disabled:opacity-50"
            data-playbook-item={item.key}
            disabled={disabled || item.disabled}
            onclick={() => onSelectPrompt(item)}
          >
            <span class="svadmin-copilot-playbook__item-title text-xs font-semibold">{item.label}</span>
            {#if item.description}
              <span class="svadmin-copilot-playbook__item-desc text-[11px] text-muted-foreground">{item.description}</span>
            {/if}
          </button>
        {/each}
      </div>
    {/if}
  </section>
{/if}
