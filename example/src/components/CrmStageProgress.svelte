<script lang="ts">
  let { label, count, total, amount }: {
    label: string;
    count: number;
    total: number;
    amount?: string;
  } = $props();

  const percentage = $derived(total > 0 ? Math.min(100, Math.max(0, count / total * 100)) : 0);
</script>

<div class="min-w-0 border-b border-border py-4">
  <div class="mb-2 flex items-baseline justify-between gap-4 text-sm leading-5 text-foreground">
    <span class="font-medium wrap-anywhere">{label}</span>
    <span class="shrink-0 tabular-nums">{count}</span>
  </div>
  <div
    class="h-1.5 w-full overflow-hidden rounded-full bg-muted"
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={percentage}
  >
    <div
      class="fill h-full rounded-full bg-primary transition-[width] duration-200 ease-out motion-reduce:transition-none"
      style:width={`${percentage}%`}
    ></div>
  </div>
  {#if amount}
    <div class="mt-2 text-xs leading-4 text-muted-foreground tabular-nums wrap-anywhere">{amount}</div>
  {/if}
</div>
