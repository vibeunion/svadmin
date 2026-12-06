<script lang="ts">
  export interface LiteDualAxesDatum {
    label: string;
    barValue: number;
    lineValue: number;
  }

  interface Props {
    title?: string;
    data?: LiteDualAxesDatum[];
    barLabel?: string;
    lineLabel?: string;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Dual axes chart',
    data = [],
    barLabel = 'Bar',
    lineLabel = 'Line',
    emptyText = 'No data',
    class: className = '',
  }: Props = $props();

  const w = 320;
  const h = 160;
  const pad = 24;
  const maxBar = $derived(Math.max(1, ...data.map((d) => d.barValue)));
  const maxLine = $derived(Math.max(1, ...data.map((d) => d.lineValue)));
  const stepX = $derived(data.length > 0 ? (w - pad * 2) / data.length : w);
  const linePoints = $derived(
    data
      .map((d, i) => `${pad + i * stepX + stepX / 2},${h - pad - (d.lineValue / maxLine) * (h - pad * 2)}`)
      .join(' '),
  );
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="dual-axes">
  <h2>{title}</h2>
  {#if data.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${title} chart`}>
      <title>{title} chart</title>
      {#each data as item, i (item.label + i)}
        {@const bh = (item.barValue / maxBar) * (h - pad * 2)}
        {@const bx = pad + i * stepX + stepX * 0.2}
        <rect x={bx} y={h - pad - bh} width={Math.max(8, stepX * 0.6)} height={bh} fill="#165DFF" rx="2" />
      {/each}
      {#if linePoints}
        <polyline points={linePoints} fill="none" stroke="#FF7D00" stroke-width="2" />
      {/if}
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Label</th><th>{barLabel}</th><th>{lineLabel}</th></tr>
      </thead>
      <tbody>
        {#each data as item (item.label)}
          <tr><td>{item.label}</td><td>{item.barValue}</td><td>{item.lineValue}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>
