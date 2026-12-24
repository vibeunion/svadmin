<script lang="ts">
  import { Search } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  type Props = { value?: string; class?: string; placeholder?: string };
  let { value = $bindable(''), class: className = '', placeholder = 'Search microphones…' }: Props = $props();
</script>

<label class={cn('flex items-center gap-2', className)}><Search size={14} aria-hidden="true" /><span class="sr-only">Search microphones</span><input class="min-h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="search" bind:value {placeholder} /></label>
