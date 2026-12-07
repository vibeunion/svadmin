<script lang="ts">
  export interface LiteCandlestickDatum {
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
  }

  interface Props {
    title?: string;
    data?: LiteCandlestickDatum[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Candlestick chart', data = [], emptyText = 'No data', class: className = '' }: Props = $props();

  const width = 320;
  const height = 160;
  const pad = 20;
  const maxPrice = $derived(Math.max(1, ...data.map((item) => item.high)));
  const minPrice = $derived(Math.min(...data.map((item) => item.low), maxPrice));
  const span = $derived(Math.max(1, maxPrice - minPrice));
  const step = $derived(data.length > 0 ? (width - pad * 2) / data.length : width);
  const scale = $derived((value: number) => height - pad - ((value - minPrice) / span) * (height - pad * 2));
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="candlestick">
  <h2>{title}</h2>
  {#if data.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title} chart`}>
      <title>{title} chart</title>
      {#each data as item, index (item.date + index)}
        {@const x = pad + index * step + step / 2}
        {@const rising = item.close >= item.open}
        {@const bodyTop = scale(Math.max(item.open, item.close))}
        {@const bodyHeight = Math.max(1, Math.abs(scale(item.open) - scale(item.close)))}
        <line x1={x} y1={scale(item.high)} x2={x} y2={scale(item.low)} stroke={rising ? '#00B42A' : '#F53F3F'} />
        <rect
          x={x - Math.max(1.5, step * 0.28)}
          y={bodyTop}
          width={Math.max(3, step * 0.56)}
          height={bodyHeight}
          fill={rising ? '#00B42A' : '#F53F3F'}
          fill-opacity="0.85"
        />
      {/each}
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Date</th><th>Open</th><th>High</th><th>Low</th><th>Close</th></tr>
      </thead>
      <tbody>
        {#each data as item (item.date)}
          <tr>
            <td>{item.date}</td><td>{item.open}</td><td>{item.high}</td>
            <td>{item.low}</td><td>{item.close}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>