<script lang="ts">
  import { ChevronDown } from '@lucide/svelte';

  let { value = '', options = [], title = '', onchange }: {
    value?: string;
    options: Array<{ value: string; label: string }>;
    title?: string;
    onchange?: (value: string) => void;
  } = $props();
</script>

<div class="relative inline-flex items-center">
  <select
    class="svadmin-toolbar-select h-8 cursor-pointer appearance-none rounded-md border-0 bg-transparent py-0 ps-2 pe-6 text-[13px] text-[var(--editor-fg,var(--foreground))] transition-colors duration-150 ease-out hover:bg-muted/70 focus:bg-muted/70 focus:outline-none"
    {value}
    {title}
    aria-label={title}
    onchange={(e) => {
      const target = e.target as HTMLSelectElement;
      onchange?.(target.value);
    }}
  >
    {#each options as opt, _i (_i)}
      <option value={opt.value} selected={opt.value === value}>{opt.label}</option>
    {/each}
  </select>
  <ChevronDown aria-hidden="true" class="pointer-events-none absolute end-1.5 h-3 w-3 text-muted-foreground" />
</div>
