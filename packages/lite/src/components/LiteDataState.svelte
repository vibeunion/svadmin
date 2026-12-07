<script lang="ts">
  interface Props {
    title?: string;
    state?: 'loading' | 'empty' | 'error' | 'ready';
    description?: string;
    error?: string;
    actionLabel?: string;
    actionHref?: string;
    class?: string;
  }

  let {
    title = 'Data state',
    state = 'ready',
    description = '',
    error = '',
    actionLabel = '',
    actionHref = '',
    class: className = '',
  }: Props = $props();
</script>

<section class={className} aria-label={title} data-kind="data-state" data-state={state} aria-busy={state === 'loading' ? 'true' : 'false'}>
  {#if state === 'loading'}
    <p class="lite-muted" role="status">Loading {title}…</p>
  {:else if state === 'error'}
    <p class="lite-badge lite-badge-danger">{error || 'Request failed'}</p>
  {:else if state === 'empty'}
    <p class="lite-muted">{description || 'No data'}</p>
  {:else}
    {#if description}<p>{description}</p>{/if}
    {#if actionLabel && actionHref}<a class="lite-btn" href={actionHref}>{actionLabel}</a>{/if}
  {/if}
</section>