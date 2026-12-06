<script lang="ts">
  interface SnapshotEntry {
    version: string;
    timestamp: string;
    summary: string;
  }

  let {
    title = 'Snapshot History (SSR)',
    snapshots = [],
    class: className = '',
  }: {
    title?: string;
    snapshots?: SnapshotEntry[];
    class?: string;
  } = $props();
</script>

<section class="lite-card lite-snapshot-replay {className}" data-svadmin-component="LiteSnapshotTimelineReplay" style="padding: 16px;">
  <h3 style="margin:0 0 10px;font-size:14px;">{title}</h3>
  <ol style="margin:0;padding-left:18px;">
    {#each snapshots as item (item.version)}
      <li style="margin-bottom:6px;">
        <strong>{item.version}</strong> <span class="lite-muted">({item.timestamp})</span> — {item.summary}
      </li>
    {/each}
  </ol>
</section>
