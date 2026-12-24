<script lang="ts">
  import { RefreshCcw } from '@lucide/svelte';
  import type { CopilotPromptGroup, CopilotPromptPlaybookItem } from './CopilotPromptPlaybook.svelte';
  import CopilotPromptPlaybook from './CopilotPromptPlaybook.svelte';
  import { cn } from '../utils.js';

  type Props = {
    provider: boolean;
    hasActiveStream: boolean;
    promptGroups: readonly CopilotPromptGroup[];
    suggestions: readonly string[];
    onSelectPrompt: (prompt: string) => void;
    onRefresh: () => void;
  };

  let { provider, hasActiveStream, promptGroups, suggestions, onSelectPrompt, onRefresh }: Props = $props();
</script>

<div class="mb-3 flex items-center justify-between">
  <h3 class="text-xs font-semibold uppercase text-muted-foreground">Smart insights &amp; Thread</h3>
  <button type="button" class="inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 border-border bg-transparent text-foreground hover:bg-muted min-h-8 px-2" aria-label="Refresh insights" disabled={!provider} onclick={onRefresh}>
    <RefreshCcw class={cn('size-3.5', hasActiveStream && 'animate-spin')} aria-hidden="true" />
  </button>
</div>

{#if provider && promptGroups.length > 0}
  <CopilotPromptPlaybook groups={promptGroups} onSelectPrompt={(item: CopilotPromptPlaybookItem) => onSelectPrompt(item.prompt)} />
{:else if provider && suggestions.length > 0}
  <div class="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Suggested prompts" data-testid="copilot-suggestions">
    {#each suggestions as suggestion (suggestion)}
      <button
        type="button"
        class="svadmin-copilot-chip cursor-pointer rounded-full border border-border bg-card px-2 py-1 text-start text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        data-copilot-suggestion={suggestion}
        onclick={() => onSelectPrompt(suggestion)}
      >{suggestion}</button>
    {/each}
  </div>
{/if}
