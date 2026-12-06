<script lang="ts">
  import { Badge } from '../ui/badge/index.js';

  let { value, options, maxTagCount }: {
    value: (string | number)[] | null | undefined;
    options?: { label: string; value: string | number }[];
    maxTagCount?: number | undefined;
  } = $props();

  const items = $derived(Array.isArray(value) ? value : []);
  const visibleItems = $derived(maxTagCount !== undefined && maxTagCount >= 0 ? items.slice(0, maxTagCount) : items);
  const overflowCount = $derived(maxTagCount !== undefined && maxTagCount >= 0 ? Math.max(0, items.length - maxTagCount) : 0);
</script>

{#if items.length > 0}
  <div class="flex flex-wrap gap-1">
    {#each visibleItems as v, _i (_i)}
      {@const label = options?.find((o: { label: string; value: string | number }) => o.value === v)?.label ?? String(v)}
      <Badge variant="secondary" class="font-normal">{label}</Badge>
    {/each}
    {#if overflowCount > 0}
      <Badge variant="outline" class="font-normal">+{overflowCount}</Badge>
    {/if}
  </div>
{:else}
  <span class="text-muted-foreground">—</span>
{/if}
