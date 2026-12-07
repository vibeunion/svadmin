<script lang="ts">
  export interface LiteCalendarHeatmapDatum {
    date: string;
    value: number;
  }

  interface Props {
    title?: string;
    data?: LiteCalendarHeatmapDatum[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Calendar heatmap chart', data = [], emptyText = 'No data', class: className = '' }: Props = $props();

  const cell = 12;
  const gap = 2;
  const maxValue = $derived(Math.max(1, ...data.map((item) => item.value)));
  const rows = $derived(data.length === 0 ? 0 : Math.ceil(data.length / 7));
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="calendar-heatmap">
  <h2>{title}</h2>
  {#if data.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg
      viewBox={`0 0 ${7 * (cell + gap)} ${rows * (cell + gap)}`}
      role="img"
      aria-label={`${title} chart`}
    >
      <title>{title} chart</title>
      {#each data as item, index (item.date + index)}
        {@const opacity = 0.12 + (item.value / maxValue) * 0.88}
        <rect
          x={(index % 7) * (cell + gap)}
          y={Math.floor(index / 7) * (cell + gap)}
          width={cell}
          height={cell}
          rx="2"
          fill="#165DFF"
          fill-opacity={opacity}
        >
          <title>{item.date}: {item.value}</title>
        </rect>
      {/each}
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Date</th><th>Value</th></tr>
      </thead>
      <tbody>
        {#each data as item (item.date)}
          <tr><td>{item.date}</td><td>{item.value}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>