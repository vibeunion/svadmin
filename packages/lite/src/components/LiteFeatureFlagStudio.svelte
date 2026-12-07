<script lang="ts">
  export interface LiteFeatureFlag {
    key: string;
    name: string;
    enabled: boolean;
    rolloutPercentage?: number;
    description?: string;
    environment?: string;
  }

  interface Props {
    title?: string;
    flags?: LiteFeatureFlag[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Feature flags',
    flags = [],
    emptyText = 'No feature flags',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="feature-flag-studio">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if flags.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Flag</th><th scope="col">Environment</th><th scope="col">Enabled</th><th scope="col">Rollout</th></tr></thead>
          <tbody>
            {#each flags as flag (flag.key)}
              <tr><td>{flag.name}</td><td>{flag.environment ?? '—'}</td><td>{flag.enabled ? 'on' : 'off'}</td><td>{flag.rolloutPercentage ?? 0}%</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>