<script lang="ts">
  export interface LiteFilterTag {
    label: string;
    value?: string;
    href?: string;
    removable?: boolean;
  }

  interface Props {
    title?: string;
    tags?: LiteFilterTag[];
    clearHref?: string;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Filters',
    tags = [],
    clearHref = '',
    emptyText = 'No filters',
    class: className = '',
  }: Props = $props();
</script>

<section class={className} aria-label={title} data-kind="filter-tag-bar">
  {#if tags.length === 0}
    <p class="lite-muted">{emptyText}</p>
  {:else}
    <ul class="lite-chart-legend">
      {#each tags as tag (tag.label + (tag.value ?? ''))}
        <li>
          <span class="lite-badge">{tag.label}{tag.value ? `: ${tag.value}` : ''}</span>
          {#if tag.href}<a href={tag.href}>{tag.removable === false ? 'view' : 'remove'}</a>{/if}
        </li>
      {/each}
      {#if clearHref}<li><a href={clearHref}>clear all</a></li>{/if}
    </ul>
  {/if}
</section>