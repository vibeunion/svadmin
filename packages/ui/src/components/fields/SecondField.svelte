<script lang="ts">
  import { cn } from '../../utils.js';

  interface Props {
    value: number | null | undefined;
    nullLabel?: string;
    class?: string;
  }

  let { value, nullLabel = '—', class: className = '' }: Props = $props();

  const formatted = $derived.by(() => {
    if (value == null || !Number.isFinite(value)) return nullLabel;
    const total = Math.max(0, Math.floor(value));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return h > 0 ? `${h}h ${pad(m)}m ${pad(s)}s` : m > 0 ? `${m}m ${pad(s)}s` : `${s}s`;
  });
</script>

<span class={cn('field-second font-mono text-xs tabular-nums text-foreground', className)}>{formatted}</span>
