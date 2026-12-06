<script lang="ts">
  import { cn } from '../../utils.js';

  interface Props {
    value: number | string | null | undefined;
    bordered?: boolean;
    class?: string;
  }

  let { value, bordered = false, class: className = '' }: Props = $props();
  const num = $derived(Number(value));
  const topRank = $derived(Number.isFinite(num) && num >= 1 && num <= 3 ? num : 0);
</script>

<span
  data-svadmin-field-index
  data-bordered={bordered ? 'true' : undefined}
  data-top-rank={topRank > 0 ? String(topRank) : undefined}
  class={cn(
    'inline-flex items-center justify-center font-mono text-xs tabular-nums',
    bordered
      ? topRank > 0
        ? 'size-5 rounded-full bg-primary text-primary-foreground font-semibold'
        : 'size-5 rounded-full bg-muted text-muted-foreground'
      : 'text-muted-foreground',
    className,
  )}
>
  {value ?? '—'}
</span>
