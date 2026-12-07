<script lang="ts">
  export interface LiteUsageMetric {
    key: string;
    label: string;
    used: number;
    total: number;
    unit?: string;
    warningThreshold?: number;
    criticalThreshold?: number;
  }

  interface Props {
    title?: string;
    tier?: string;
    renewalDate?: string;
    metrics?: LiteUsageMetric[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Plan & usage',
    tier = '',
    renewalDate = '',
    metrics = [],
    emptyText = 'No usage metrics',
    class: className = '',
  }: Props = $props();

  const percent = (metric: LiteUsageMetric): number =>
    metric.total > 0 ? Math.min(100, Math.round((metric.used / metric.total) * 100)) : 0;
</script>

<section class="lite-card {className}" aria-label={title} data-kind="usage-card">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{tier}{renewalDate ? ` · renews ${renewalDate}` : ''}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if metrics.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Metric</th><th scope="col">Usage</th><th scope="col">Percent</th></tr></thead>
          <tbody>
            {#each metrics as metric (metric.key)}
              <tr>
                <td>{metric.label}</td>
                <td>{metric.used} / {metric.total}{metric.unit ? ` ${metric.unit}` : ''}</td>
                <td>{percent(metric)}%</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>