<script lang="ts">
  export interface LiteAvMarker {
    id: string;
    timestampSeconds: number;
    title: string;
    level?: string;
    deduction?: number;
    description?: string;
  }

  interface Props {
    title?: string;
    mediaTitle?: string;
    mediaType?: string;
    durationSeconds?: number;
    operatorName?: string;
    markers?: LiteAvMarker[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Audio/video inspection',
    mediaTitle = '',
    mediaType = 'video',
    durationSeconds = 0,
    operatorName = '',
    markers = [],
    emptyText = 'No violations',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="audio-visual-inspector">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{mediaTitle || title}</h2>
      <p class="lite-card-subtitle">{mediaType} · {durationSeconds}s{operatorName ? ` · ${operatorName}` : ''}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if markers.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Time</th><th scope="col">Title</th><th scope="col">Level</th><th scope="col">Deduction</th></tr></thead>
          <tbody>
            {#each markers as marker (marker.id)}
              <tr><td>{marker.timestampSeconds}s</td><td>{marker.title}</td><td>{marker.level ?? '—'}</td><td>{marker.deduction ?? 0}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>