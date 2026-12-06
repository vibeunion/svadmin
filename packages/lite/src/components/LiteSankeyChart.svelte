<script lang="ts">
  interface SankeyLink {
    source: string;
    target: string;
    value: number;
  }

  let {
    title = 'Flow Distribution (SSR)',
    links = [],
    class: className = '',
  }: {
    title?: string;
    links?: SankeyLink[];
    class?: string;
  } = $props();
</script>

<section class="lite-card lite-sankey-chart {className}" data-svadmin-component="LiteSankeyChart" style="padding: 16px;">
  <h3 style="margin:0 0 10px;font-size:14px;">{title}</h3>
  <table class="lite-table" style="width:100%;border-collapse:collapse;">
    <thead>
      <tr>
        <th style="text-align:start;">Source</th>
        <th style="text-align:start;">Target</th>
        <th style="text-align:end;">Weight</th>
      </tr>
    </thead>
    <tbody>
      {#each links as link, idx (`${link.source}-${link.target}-${idx}`)}
        <tr>
          <td>{link.source}</td>
          <td>{link.target}</td>
          <td style="text-align:end;">{link.value}</td>
        </tr>
      {/each}
    </tbody>
  </table>
</section>
