<script lang="ts">
  export interface LiteIpAccessRule {
    id: string;
    type: string;
    value: string;
    action: string;
    description?: string;
    enabled: boolean;
    expiresAt?: string | null;
  }

  interface Props {
    title?: string;
    rules?: LiteIpAccessRule[];
    mode?: 'whitelist' | 'blacklist' | string;
    currentClientIp?: string;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'IP access rules',
    rules = [],
    mode = 'whitelist',
    currentClientIp = '',
    emptyText = 'No IP rules',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="ip-access-rules" data-mode={mode}>
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">Mode: {mode}{currentClientIp ? ` · Client: ${currentClientIp}` : ''}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if rules.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Type</th><th scope="col">Value</th><th scope="col">Action</th><th scope="col">Enabled</th><th scope="col">Expires</th></tr></thead>
          <tbody>
            {#each rules as rule (rule.id)}
              <tr>
                <td>{rule.type}</td><td>{rule.value}</td><td>{rule.action}</td>
                <td>{rule.enabled ? 'yes' : 'no'}</td><td>{rule.expiresAt ?? 'never'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>