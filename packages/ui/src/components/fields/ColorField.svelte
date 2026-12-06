<script lang="ts">
  import { cn } from '../../utils.js';

  interface Props {
    value: string | null | undefined;
    nullLabel?: string;
    class?: string;
  }

  let { value, nullLabel = '—', class: className = '' }: Props = $props();

  const colorText = $derived(typeof value === 'string' ? value.trim() : '');
</script>

{#if colorText}
  <span class={cn('field-color inline-flex items-center gap-1.5 text-xs font-mono text-foreground', className)}><span
    class="inline-block size-3.5 shrink-0 rounded-sm border border-border/80 shadow-xs"
    style:background-color={colorText}
    aria-hidden="true"
  ></span><span>{colorText}</span></span>
{:else}
  <span class={cn('field-color text-muted-foreground text-sm', className)}>{nullLabel}</span>
{/if}
