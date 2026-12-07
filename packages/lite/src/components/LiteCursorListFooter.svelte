<script lang="ts">
  interface Props {
    label?: string;
    page?: number;
    loadedCount?: number;
    hasPrevious?: boolean;
    hasNext?: boolean;
    previousHref?: string;
    nextHref?: string;
    note?: string;
    class?: string;
  }

  let {
    label = 'Records',
    page = 1,
    loadedCount = 0,
    hasPrevious = false,
    hasNext = false,
    previousHref = '',
    nextHref = '',
    note = '',
    class: className = '',
  }: Props = $props();
</script>

<nav class={className} aria-label={`${label} pagination`} data-kind="cursor-list-footer">
  <span class="lite-muted">Page {page} · {loadedCount} {label}{note ? ` · ${note}` : ''}</span>
  {#if hasPrevious && previousHref}<a class="lite-btn" href={previousHref} rel="prev">Previous</a>{/if}
  {#if hasNext && nextHref}<a class="lite-btn" href={nextHref} rel="next">Next</a>{/if}
</nav>