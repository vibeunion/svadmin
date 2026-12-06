<script lang="ts">
  interface Props {
    value?: [number | null | undefined, number | null | undefined] | null | undefined;
  }

  let { value }: Props = $props();

  const formatted = $derived.by(() => {
    if (!Array.isArray(value)) return '—';
    const start = typeof value[0] === 'number' && !Number.isNaN(value[0]) ? String(value[0]) : '—';
    const end = typeof value[1] === 'number' && !Number.isNaN(value[1]) ? String(value[1]) : '—';
    if (start === '—' && end === '—') return '—';
    return `${start} ~ ${end}`;
  });
</script>

<span class="svadmin-digit-range-display text-sm tabular-nums text-foreground" data-svadmin-component="DigitRangeField">
  {formatted}
</span>
