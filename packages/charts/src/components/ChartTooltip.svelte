<script lang="ts">
  interface Props {
    title?: string | undefined;
    seriesName?: string | undefined;
    value?: string | number | undefined;
    color?: string | undefined;
  }

  let { title, seriesName, value, color }: Props = $props();
</script>

{#if title !== undefined || value !== undefined}
  <div
    class="inline-flex items-center gap-2 rounded-md border border-border bg-popover px-2.5 py-1 text-xs text-popover-foreground shadow-xs"
    data-chart-tooltip
    role="status"
    aria-live="polite"
  >
    {#if color}
      <span class="h-2 w-2 shrink-0 rounded-full" style:background-color={color} aria-hidden="true"></span>
    {/if}
    {#if title !== undefined}<span class="font-medium">{title}</span>{/if}
    {#if seriesName !== undefined}<span class="text-muted-foreground">{seriesName}:</span>{/if}
    {#if value !== undefined}<span class="font-semibold tabular-nums">{value}</span>{/if}
  </div>
{/if}
