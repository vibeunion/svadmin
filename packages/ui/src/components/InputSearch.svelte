<script lang="ts">
  import { Loader2, Search, X } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';

  let {
    value = $bindable(''),
    placeholder = '',
    disabled = false,
    loading = false,
    allowClear = false,
    enterButton = false,
    size = 'md',
    class: className = '',
    onsearch,
    onchange,
    oninput,
  }: {
    value?: string;
    placeholder?: string;
    disabled?: boolean;
    loading?: boolean;
    allowClear?: boolean;
    enterButton?: boolean | string;
    size?: 'sm' | 'md' | 'lg';
    class?: string;
    onsearch?: ((value: string) => void) | undefined;
    onchange?: (value: string) => void;
    oninput?: (event: Event) => void;
  } = $props();

  function triggerSearch() {
    if (disabled || loading) return;
    onsearch?.(value);
  }
</script>

<div class={cn('svadmin-input-search inline-flex items-stretch', className)} data-svadmin-component="InputSearch">
  <div class="relative flex-1 min-w-0">
    <Input
      bind:value
      {placeholder}
      {disabled}
      size={size === 'md' ? 'default' : size}
      class={cn(enterButton ? 'rounded-e-none' : '', allowClear && value ? 'pe-8' : '')}
      oninput={(e: Event) => {
        oninput?.(e);
        if (e.currentTarget instanceof HTMLInputElement) onchange?.(e.currentTarget.value);
      }}
      onkeydown={(e: KeyboardEvent) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          triggerSearch();
        }
      }}
    />
    {#if allowClear && value && !disabled}
      <button
        type="button"
        class="absolute inset-y-0 end-2 flex items-center text-muted-foreground hover:text-foreground"
        aria-label="Clear search"
        onclick={() => {
          value = '';
          onchange?.('');
          onsearch?.('');
        }}
      >
        <X class="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    {/if}
  </div>
  <Button
    type="button"
    variant={enterButton ? 'default' : 'outline'}
    size={size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'default'}
    disabled={disabled || loading}
    class={cn(enterButton ? 'rounded-s-none' : 'ms-1.5')}
    aria-label={typeof enterButton === 'string' ? enterButton : 'Search'}
    onclick={triggerSearch}
  >
    {#if loading}
      <Loader2 class="h-4 w-4 animate-spin" aria-hidden="true" />
    {:else if typeof enterButton === 'string'}
      {enterButton}
    {:else}
      <Search class="h-4 w-4" aria-hidden="true" />
    {/if}
  </Button>
</div>
