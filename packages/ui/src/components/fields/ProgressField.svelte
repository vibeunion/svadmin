<script lang="ts">
  import { cn } from '../../utils.js';

  interface Props {
    value: number | null | undefined;
    class?: string;
  }

  let { value, class: className = '' }: Props = $props();
  const pct = $derived(typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0);
</script>

{#if value == null || Number.isNaN(Number(value))}
  <span class={cn('text-sm text-muted-foreground', className)}>—</span>
{:else}
  <div class={cn('flex items-center gap-2 min-w-24', className)} data-svadmin-field-progress>
    <div class="h-2 flex-1 overflow-hidden rounded-full bg-muted">
      <div
        class={cn('h-full rounded-full transition-all', pct >= 100 ? 'bg-success' : 'bg-primary')}
        style={`width:${pct}%;`}
      ></div>
    </div>
    <span class="w-9 text-end font-mono text-xs tabular-nums text-muted-foreground">{pct}%</span>
  </div>
{/if}
