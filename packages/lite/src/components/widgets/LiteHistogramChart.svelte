<script lang="ts">
  interface Props {
    title?: string;
    values?: number[];
    bins?: number;
    emptyText?: string;
    class?: string;
  }

  let { title = 'Histogram chart', values = [], bins = 8, emptyText = 'No data', class: className = '' }: Props = $props();

  const bounds = $derived.by(() => {
    if (values.length === 0) return { min: 0, max: 0 };
    const min = Math.min(...values);
    const max = Math.max(...values);
    return { min, max: max === min ? min + 1 : max };
  });
  const counts = $derived.by(() => {
    if (values.length === 0) return [] as number[];
    const size = Math.max(1, Math.floor(bins));
    const step = (bounds.max - bounds.min) / size;
    return Array.from({ length: size }, (_, index) =>
      values.filter((value) => value >= bounds.min + index * step && (index === size - 1 ? value <= bounds.max : value < bounds.min + (index + 1) * step)).length,
    );
  });
  const peak = $derived(Math.max(1, ...counts));
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="histogram">
  <h2>{title}</h2>
  {#if values.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg viewBox={`0 0 320 160`} role="img" aria-label={`${title} chart`}>
      <title>{title} chart</title>
      {#each counts as count, index (index)}
        {@const width = 320 / Math.max(1, counts.length)}
        {@const height = (count / peak) * 120}
        <rect
          x={index * width + 2}
          y={140 - height}
          width={Math.max(1, width - 4)}
          height={height}
          fill="#165DFF"
          fill-opacity="0.8"
        />
      {/each}
      <line x1="0" y1="140" x2="320" y2="140" stroke="#C9CDD4" />
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Bin</th><th>Count</th></tr>
      </thead>
      <tbody>
        {#each counts as count, index (index)}
          <tr><td>{index + 1}</td><td>{count}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>