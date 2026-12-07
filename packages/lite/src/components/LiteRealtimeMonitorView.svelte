<script lang="ts">
  interface Props {
    title?: string;
    description?: string;
    liveStatus?: string;
    metrics?: Array<{ label: string; value: string | number; subtext?: string; status?: string }>;
    bitrate?: string;
    viewersCount?: number;
    logs?: Array<{ id: string; time: string; level: string; message: string }>;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Realtime monitor',
    description = '',
    liveStatus = 'offline',
    metrics = [],
    bitrate = '',
    viewersCount,
    logs = [],
    emptyText = 'No events',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="realtime-monitor" data-status={liveStatus}>
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{liveStatus}{description ? ` · ${description}` : ''}{bitrate ? ` · ${bitrate}` : ''}{viewersCount === undefined ? '' : ` · ${viewersCount} viewers`}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if metrics.length > 0}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Metric</th><th scope="col">Value</th><th scope="col">Status</th></tr></thead>
          <tbody>
            {#each metrics as metric (metric.label)}
              <tr><td>{metric.label}</td><td>{metric.value}</td><td>{metric.status ?? 'normal'}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
    {#if logs.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Time</th><th scope="col">Level</th><th scope="col">Message</th></tr></thead>
          <tbody>
            {#each logs as log (log.id)}
              <tr><td>{log.time}</td><td>{log.level}</td><td>{log.message}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>