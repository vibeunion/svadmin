<script lang="ts">
  import { untrack } from 'svelte';
  import { resolveValueEnumEntry, useDict } from '@svadmin/core';
  import { cn } from '../utils.js';

  interface Props {
    dict: string;
    value: unknown;
    displayMode?: 'tag' | 'badge' | 'text' | undefined;
    fallback?: string | undefined;
    ellipsis?: boolean | undefined;
  }

  let { dict, value, displayMode = 'tag', fallback = '-', ellipsis = false }: Props = $props();

  const dictHandle = useDict(untrack(() => dict));
  const entry = $derived(resolveValueEnumEntry(dictHandle.valueEnum, value));
  const labelText = $derived(
    entry?.text ?? (value === undefined || value === null || value === '' ? fallback : String(value)),
  );
</script>

{#if entry && displayMode === 'badge'}
  <span class="inline-flex items-center gap-1.5" data-svadmin-dict-value={dict}>
    <span
      class={cn(
        'h-1.5 w-1.5 rounded-full',
        entry.status === 'success' && 'bg-success',
        entry.status === 'processing' && 'bg-primary animate-pulse',
        entry.status === 'warning' && 'bg-warning',
        entry.status === 'error' && 'bg-destructive',
        entry.status === 'default' && 'bg-muted-foreground',
      )}
      style={entry.color ? `background-color: ${entry.color};` : undefined}
    ></span>
    <span class={cn(ellipsis && 'truncate max-w-full')}>{labelText}</span>
  </span>
{:else if entry}
  <span
    class={cn(
      'inline-flex items-center rounded-[2px] border px-2 py-0.5 text-[11px] font-medium leading-none',
      entry.status === 'success' && 'bg-success/10 text-success border-success/30',
      entry.status === 'warning' && 'bg-warning/10 text-warning border-warning/30',
      entry.status === 'error' && 'bg-destructive/10 text-destructive border-destructive/30',
      entry.status === 'processing' && 'bg-primary/10 text-primary border-primary/30',
      entry.status === 'default' && 'bg-muted text-muted-foreground border-border',
    )}
    data-svadmin-dict-value={dict}
  >
    {labelText}
  </span>
{:else}
  <span class={cn(ellipsis && 'truncate max-w-full')} data-svadmin-dict-value={dict}>{labelText}</span>
{/if}
