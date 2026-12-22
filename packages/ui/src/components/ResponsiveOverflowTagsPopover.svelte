<script lang="ts" generics="TKey = unknown">
  import { X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import * as Popover from './ui/popover/index.js';

  export interface OverflowTagEntry<TKey = unknown> {
    readonly key: string;
    readonly label: string;
    readonly rawValue: TKey;
  }

  interface Props<TKey = unknown> {
    items: readonly OverflowTagEntry<TKey>[];
    disabled?: boolean;
    badgeClass?: string;
    badgeStyle?: string;
    removeAriaLabel?: (label: string) => string;
    onRemove?: (rawValue: TKey, event: MouseEvent) => void;
    children?: Snippet;
  }

  let {
    items,
    disabled = false,
    badgeClass = '',
    badgeStyle,
    removeAriaLabel = (label) => `Remove ${label}`,
    onRemove,
    children,
  }: Props<TKey> = $props();

  let open = $state(false);
</script>

{#if items.length > 0}
  <Popover.Root bind:open>
    <Popover.Trigger>
      {#snippet child({ props })}
        <button
          type="button"
          {...props}
          class={cn(
            'inline-flex h-5 shrink-0 items-center rounded border border-border bg-muted/60 px-1.5 py-0 text-[11px] font-medium text-foreground hover:border-primary/60 cursor-pointer',
            badgeClass,
          )}
          style={badgeStyle}
          data-testid="responsive-overflow-tags-trigger"
          data-omitted-count={items.length}
          onclick={(e) => {
            e.stopPropagation();
            open = !open;
          }}
        >
          {#if children}
            {@render children()}
          {:else}
            +{items.length}
          {/if}
        </button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content
      class="z-50 max-h-56 w-auto min-w-[11rem] max-w-[18rem] overflow-y-auto rounded-md border border-border bg-popover p-2 shadow-md"
      side="top"
      align="start"
      data-testid="responsive-overflow-tags-popover"
    >
      <div class="flex flex-wrap gap-1.5" role="list" aria-label="Collapsed selected items">
        {#each items as entry (entry.key)}
          <span
            role="listitem"
            class="inline-flex h-5 max-w-full items-center gap-1 rounded bg-secondary px-1.5 text-[11px] text-secondary-foreground"
            data-overflow-tag={entry.key}
          >
            <span class="truncate">{entry.label}</span>
            {#if !disabled && onRemove}
              <button
                type="button"
                class="inline-flex size-3.5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-destructive cursor-pointer"
                aria-label={removeAriaLabel(entry.label)}
                data-testid="responsive-overflow-tag-remove-{entry.key}"
                onclick={(e) => {
                  e.stopPropagation();
                  onRemove(entry.rawValue, e);
                }}
              >
                <X class="size-2.5" aria-hidden="true" />
              </button>
            {/if}
          </span>
        {/each}
      </div>
    </Popover.Content>
  </Popover.Root>
{/if}
