<script lang="ts">
  import type {
    ChatMentionEntityItem,
    ChatSlashCommandItem,
    DetectedChatInputTrigger,
  } from '../chat-input-triggers.js';

  export interface ChatRichTriggerMenuProps {
    readonly trigger: DetectedChatInputTrigger;
    readonly slashItems?: readonly ChatSlashCommandItem[];
    readonly mentionItems?: readonly ChatMentionEntityItem[];
    readonly loading?: boolean;
    readonly activeIndex?: number;
    readonly onSelectSlash?: (item: ChatSlashCommandItem) => void;
    readonly onSelectMention?: (item: ChatMentionEntityItem) => void;
  }

  let {
    trigger,
    slashItems = [],
    mentionItems = [],
    loading = false,
    activeIndex = 0,
    onSelectSlash,
    onSelectMention,
  }: ChatRichTriggerMenuProps = $props();

  const hasResults = $derived(
    trigger.kind === 'slash' ? slashItems.length > 0 : mentionItems.length > 0,
  );
</script>

{#if loading || hasResults}
  <div
    class="text-card-foreground mb-2 max-h-48 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-md"
    role="listbox"
    aria-label={trigger.kind === 'slash' ? 'Slash commands' : 'Resource mentions'}
    data-testid="chat-rich-trigger-menu"
    data-trigger-kind={trigger.kind}
  >
    {#if loading}
      <div class="px-2.5 py-1.5 text-xs text-muted-foreground" role="status">
        Searching entities…
      </div>
    {:else if trigger.kind === 'slash'}
      {#each slashItems as item, idx (item.key)}
        <button
          type="button"
          role="option"
          aria-selected={idx === activeIndex}
          data-slash-command={item.command}
          class="flex w-full items-baseline justify-between gap-2 rounded px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-muted {idx === activeIndex ? 'bg-muted font-medium' : ''}"
          onclick={() => onSelectSlash?.(item)}
        >
          <span class="truncate">
            <code class="mr-1.5 text-primary">/{item.command}</code>
            <span>{item.label}</span>
          </span>
          {#if item.description}
            <span class="text-muted-foreground shrink-0 text-[11px]">{item.description}</span>
          {/if}
        </button>
      {/each}
    {:else}
      {#each mentionItems as entity, idx (`${entity.resource ?? 'entity'}:${entity.id}`)}
        <button
          type="button"
          role="option"
          aria-selected={idx === activeIndex}
          data-mention-entity={entity.id}
          class="flex w-full items-baseline justify-between gap-2 rounded px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-muted {idx === activeIndex ? 'bg-muted font-medium' : ''}"
          onclick={() => onSelectMention?.(entity)}
        >
          <span class="truncate">
            <span class="mr-1 font-medium text-primary">@{entity.label}</span>
            {#if entity.resource}
              <span class="rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">{entity.resource}#{entity.id}</span>
            {/if}
          </span>
          {#if entity.subtitle}
            <span class="text-muted-foreground shrink-0 text-[11px]">{entity.subtitle}</span>
          {/if}
        </button>
      {/each}
    {/if}
  </div>
{/if}
