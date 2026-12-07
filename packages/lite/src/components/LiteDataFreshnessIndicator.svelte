<script lang="ts">
  interface Props {
    title?: string;
    lastUpdated?: string | number;
    status?: 'live' | 'fresh' | 'stale' | 'offline';
    pollInterval?: number;
    loading?: boolean;
    class?: string;
  }

  let {
    title = 'Data freshness',
    lastUpdated = '',
    status = 'fresh',
    pollInterval = 0,
    loading = false,
    class: className = '',
  }: Props = $props();

  const updatedText = $derived(
    lastUpdated === '' ? '—' : typeof lastUpdated === 'number' ? new Date(lastUpdated).toISOString() : lastUpdated,
  );
</script>

<section class="lite-card {className}" aria-label={title} data-kind="data-freshness">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    <dl class="lite-descriptions">
      <div><dt>Status</dt><dd>{loading ? 'loading' : status}</dd></div>
      <div><dt>Last updated</dt><dd>{updatedText}</dd></div>
      <div><dt>Poll interval</dt><dd>{pollInterval === 0 ? 'off' : `${pollInterval}s`}</dd></div>
    </dl>
  </div>
</section>