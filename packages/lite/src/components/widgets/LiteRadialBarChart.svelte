<script lang="ts">
  export interface LiteRadialBarDatum {
    label: string;
    value: number;
    max?: number;
  }

  interface Props {
    title?: string;
    data?: LiteRadialBarDatum[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Radial bar chart', data = [], emptyText = 'No data', class: className = '' }: Props = $props();
  const palette = ['#165DFF', '#FF7D00', '#00B42A', '#F53F3F', '#8B5CF6'];
  const cx = 80;
  const cy = 80;
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="radial-bar">
  <h2>{title}</h2>
  {#if data.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg viewBox="0 0 160 160" role="img" aria-label={`${title} chart`}>
      <title>{title} chart</title>
      {#each data as item, i (item.label + i)}
        {@const r = Math.max(12, 64 - i * 12)}
        {@const c = 2 * Math.PI * r}
        {@const pct = Math.max(0, Math.min(1, item.value / Math.max(1, item.max ?? 100)))}
        <circle {cx} {cy} {r} fill="none" stroke="#E5E6EB" stroke-width="6" />
        <circle
          {cx}
          {cy}
          {r}
          fill="none"
          stroke={palette[i % palette.length]}
          stroke-width="6"
          stroke-dasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
      {/each}
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Label</th><th>Value</th></tr>
      </thead>
      <tbody>
        {#each data as item (item.label)}
          <tr><td>{item.label}</td><td>{item.value}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>
