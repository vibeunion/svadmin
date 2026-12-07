<script lang="ts">
  export interface LiteBoxPlotDatum {
    label: string;
    min: number;
    q1: number;
    median: number;
    q3: number;
    max: number;
  }

  interface Props {
    title?: string;
    data?: LiteBoxPlotDatum[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Box plot chart', data = [], emptyText = 'No data', class: className = '' }: Props = $props();

  const width = 320;
  const left = 76;
  const track = 220;
  const maxValue = $derived(Math.max(1, ...data.map((item) => item.max)));
  const scale = $derived((value: number) => left + (value / maxValue) * track);
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="box-plot">
  <h2>{title}</h2>
  {#if data.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg viewBox={`0 0 ${width} ${Math.max(48, data.length * 34 + 12)}`} role="img" aria-label={`${title} chart`}>
      <title>{title} chart</title>
      {#each data as item, index (item.label + index)}
        {@const y = 14 + index * 34}
        <text x="4" y={y + 4} font-size="11" fill="#1D2129">{item.label}</text>
        <line x1={scale(item.min)} y1={y} x2={scale(item.max)} y2={y} stroke="#86909C" stroke-width="1" />
        <line x1={scale(item.q1)} y1={y - 8} x2={scale(item.q1)} y2={y + 8} stroke="#86909C" stroke-width="1" />
        <line x1={scale(item.q3)} y1={y - 8} x2={scale(item.q3)} y2={y + 8} stroke="#86909C" stroke-width="1" />
        <rect
          x={scale(item.q1)}
          y={y - 7}
          width={Math.max(1, scale(item.q3) - scale(item.q1))}
          height="14"
          rx="2"
          fill="#165DFF"
          fill-opacity="0.22"
          stroke="#165DFF"
        />
        <line x1={scale(item.median)} y1={y - 7} x2={scale(item.median)} y2={y + 7} stroke="#165DFF" stroke-width="2" />
      {/each}
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Label</th><th>Min</th><th>Q1</th><th>Median</th><th>Q3</th><th>Max</th></tr>
      </thead>
      <tbody>
        {#each data as item (item.label)}
          <tr>
            <td>{item.label}</td><td>{item.min}</td><td>{item.q1}</td>
            <td>{item.median}</td><td>{item.q3}</td><td>{item.max}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>