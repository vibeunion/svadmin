<script lang="ts">
  export interface LiteSunburstNode {
    name: string;
    value?: number;
    children?: LiteSunburstNode[];
  }

  interface Props {
    title?: string;
    data?: LiteSunburstNode | null;
    emptyText?: string;
    class?: string;
  }

  let { title = 'Sunburst chart', data = null, emptyText = 'No data', class: className = '' }: Props = $props();

  interface Row {
    path: string;
    depth: number;
    value: number;
  }

  function flatten(node: LiteSunburstNode, depth = 0, prefix = ''): Row[] {
    const path = prefix ? `${prefix} / ${node.name}` : node.name;
    const own = node.value ?? node.children?.reduce((sum, child) => sum + (child.value ?? 0), 0) ?? 0;
    return [
      { path, depth, value: own },
      ...(node.children ?? []).flatMap((child) => flatten(child, depth + 1, path)),
    ];
  }

  const rows = $derived(data ? flatten(data) : []);
  const total = $derived(rows[0]?.value ?? 0);
  const palette = ['#165DFF', '#FF7D00', '#00B42A', '#F53F3F', '#8B5CF6', '#06B6D4', '#F97316'];
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="sunburst">
  <h2>{title}</h2>
  {#if rows.length === 0}
    <p>{emptyText}</p>
  {:else}
    <ul class="lite-chart-legend">
      {#each rows as row, index (row.path)}
        <li style:padding-left={`${row.depth * 12}px`}>
          <span
            class="lite-chart-swatch"
            style:background={palette[row.depth % palette.length]}
            aria-hidden="true"
          ></span>
          {row.path} · {row.value}{total > 0 ? ` (${Math.round((row.value / total) * 100)}%)` : ''}
        </li>
      {/each}
    </ul>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Node</th><th>Depth</th><th>Value</th></tr>
      </thead>
      <tbody>
        {#each rows as row (row.path)}
          <tr><td>{row.path}</td><td>{row.depth}</td><td>{row.value}</td></tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>