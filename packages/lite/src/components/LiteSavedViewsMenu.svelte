<script lang="ts">
  export interface LiteSavedView {
    id: string;
    name: string;
    href?: string;
    active?: boolean;
  }

  interface Props {
    title?: string;
    views?: LiteSavedView[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Saved views',
    views = [],
    emptyText = 'No saved views',
    class: className = '',
  }: Props = $props();
</script>

<nav class={className} aria-label={title} data-kind="saved-views-menu">
  {#if views.length === 0}
    <p class="lite-muted">{emptyText}</p>
  {:else}
    <ul class="lite-chart-legend">
      {#each views as view (view.id)}
        <li data-active={view.active ? 'true' : 'false'}>
          {#if view.href}<a href={view.href} aria-current={view.active ? 'page' : undefined}>{view.name}</a>{:else}{view.name}{/if}
        </li>
      {/each}
    </ul>
  {/if}
</nav>