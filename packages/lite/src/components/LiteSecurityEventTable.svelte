<script lang="ts">
  export interface LiteSecurityEvent {
    id: string;
    time: string;
    level: string;
    actor?: string;
    action: string;
    ip?: string;
    result?: string;
  }

  interface Props {
    title?: string;
    events?: LiteSecurityEvent[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Security events',
    events = [],
    emptyText = 'No security events',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="security-event-table">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if events.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Time</th><th scope="col">Level</th><th scope="col">Actor</th><th scope="col">Action</th><th scope="col">IP</th><th scope="col">Result</th></tr></thead>
          <tbody>
            {#each events as event (event.id)}
              <tr>
                <td>{event.time}</td><td>{event.level}</td><td>{event.actor ?? '—'}</td>
                <td>{event.action}</td><td>{event.ip ?? '—'}</td><td>{event.result ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>