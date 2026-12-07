<script lang="ts">
  export interface LiteAuditSnapshotDiffItem {
    field: string;
    label?: string;
    before?: unknown;
    after?: unknown;
  }

  interface Props {
    title?: string;
    recordId?: string;
    subtitle?: string;
    operatorName?: string;
    clientIp?: string;
    actionLabel?: string;
    timestamp?: string;
    hash?: string;
    verified?: boolean;
    changes?: LiteAuditSnapshotDiffItem[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Audit snapshot',
    recordId = '',
    subtitle = '',
    operatorName = '',
    clientIp = '',
    actionLabel = '',
    timestamp = '',
    hash = '',
    verified = false,
    changes = [],
    emptyText = 'No field changes',
    class: className = '',
  }: Props = $props();

  const display = (value: unknown): string =>
    value === undefined || value === null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
</script>

<section class="lite-card {className}" aria-label={title} data-kind="audit-snapshot">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      {#if subtitle}<p class="lite-card-subtitle">{subtitle}</p>{/if}
    </div>
  </header>
  <div class="lite-card-body">
    <dl class="lite-descriptions">
      <div><dt>Record</dt><dd>{recordId || '—'}</dd></div>
      <div><dt>Operator</dt><dd>{operatorName || '—'}</dd></div>
      <div><dt>Client IP</dt><dd>{clientIp || '—'}</dd></div>
      <div><dt>Action</dt><dd>{actionLabel || '—'}</dd></div>
      <div><dt>Timestamp</dt><dd>{timestamp || '—'}</dd></div>
      <div><dt>Verified</dt><dd>{verified ? 'verified' : 'unverified'}</dd></div>
      <div><dt>Hash</dt><dd><code>{hash || '—'}</code></dd></div>
    </dl>
    {#if changes.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Field</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
          <tbody>
            {#each changes as change (change.field)}
              <tr>
                <td>{change.label ?? change.field}</td>
                <td>{display(change.before)}</td>
                <td>{display(change.after)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>