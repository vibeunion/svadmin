<script lang="ts">
  export interface LiteBulletDatum {
    label: string;
    value: number;
    target: number;
    max?: number;
  }

  interface Props {
    title?: string;
    data?: LiteBulletDatum[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Bullet chart', data = [], emptyText = 'No data', class: className = '' }: Props = $props();
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="bullet">
  <h2>{title}</h2>
  {#if data.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg viewBox={`0 0 320 ${Math.max(48, data.length * 40 + 12)}`} role="img" aria-label={`${title} chart`}>
      <title>{title} chart</title>
      {#each data as item, idx (item.label + idx)}
        {@const safeMax = Math.max(1, item.max ?? Math.max(item.value, item.target, 100))}
        {@const y = 10 + idx * 40}
        {@const valW = Math.min(200, (item.value / safeMax) * 200)}
        {@const tgtX = 100 + Math.min(200, (item.target / safeMax) * 200)}
        <text x="4" y={y + 16} font-size="11" fill="#1D2129">{item.label}</text>
        <rect x="100" y={y + 4} width="200" height="18" rx="2" fill="#F2F3F5" />
        <rect x="100" y={y + 7} width={valW} height="12" rx="2" fill="#165DFF" />
        <line x1={tgtX} y1={y + 2} x2={tgtX} y2={y + 24} stroke="#1D2129" stroke-width="2" />
      {/each}
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Label</th><th>Value</th><th>Target</th></tr>
      </thead>
      <tbody>
        {#each data as item (item.label)}
          <tr><td>{item.label}</td><td>{item.value}</td><td>{item.target}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>
