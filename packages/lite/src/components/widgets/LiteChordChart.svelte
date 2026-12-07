<script lang="ts">
  export interface LiteChordLink {
    source: string;
    target: string;
    value: number;
  }

  interface Props {
    title?: string;
    nodes?: string[];
    links?: LiteChordLink[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Chord chart', nodes = [], links = [], emptyText = 'No data', class: className = '' }: Props = $props();

  const labels = $derived(nodes.length > 0 ? nodes : [...new Set(links.flatMap((link) => [link.source, link.target]))]);
  const total = $derived(links.reduce((sum, link) => sum + link.value, 0));
  const share = $derived((value: number) => (total === 0 ? 0 : Math.round((value / total) * 100)));
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="chord">
  <h2>{title}</h2>
  {#if links.length === 0}
    <p>{emptyText}</p>
  {:else}
    <ul class="lite-chart-legend">
      {#each labels as node (node)}
        <li>{node} · {share(links.filter((link) => link.source === node || link.target === node).reduce((sum, link) => sum + link.value, 0))}%</li>
      {/each}
    </ul>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Source</th><th>Target</th><th>Value</th><th>Share</th></tr>
      </thead>
      <tbody>
        {#each links as link, index (link.source + link.target + index)}
          <tr>
            <td>{link.source}</td><td>{link.target}</td>
            <td>{link.value}</td><td>{share(link.value)}%</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>