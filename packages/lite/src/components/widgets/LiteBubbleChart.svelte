<script lang="ts">
  export interface LiteBubbleDatum {
    label: string;
    x: number;
    y: number;
    size: number;
  }

  interface Props {
    title?: string;
    data?: LiteBubbleDatum[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Bubble chart', data = [], emptyText = 'No data', class: className = '' }: Props = $props();

  const width = 320;
  const height = 160;
  const pad = 24;
  const palette = ['#165DFF', '#FF7D00', '#00B42A', '#F53F3F', '#8B5CF6'];
  const maxX = $derived(Math.max(1, ...data.map((item) => item.x)));
  const maxY = $derived(Math.max(1, ...data.map((item) => item.y)));
  const maxSize = $derived(Math.max(1, ...data.map((item) => item.size)));
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="bubble">
  <h2>{title}</h2>
  {#if data.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title} chart`}>
      <title>{title} chart</title>
      <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="#E5E6EB" />
      <line x1={pad} y1={pad} x2={pad} y2={height - pad} stroke="#E5E6EB" />
      {#each data as item, index (item.label + index)}
        {@const cx = pad + (item.x / maxX) * (width - pad * 2)}
        {@const cy = height - pad - (item.y / maxY) * (height - pad * 2)}
        {@const r = 4 + (item.size / maxSize) * 14}
        <circle cx={cx} cy={cy} r={r} fill={palette[index % palette.length]} fill-opacity="0.55" stroke={palette[index % palette.length]} />
      {/each}
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Label</th><th>X</th><th>Y</th><th>Size</th></tr>
      </thead>
      <tbody>
        {#each data as item (item.label)}
          <tr><td>{item.label}</td><td>{item.x}</td><td>{item.y}</td><td>{item.size}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>