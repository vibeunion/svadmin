<script lang="ts">
  export interface LiteNavigationRailItem {
    name: string;
    label?: string;
    href?: string;
    badge?: string;
  }

  interface Props {
    label?: string;
    items?: LiteNavigationRailItem[];
    activeRootName?: string;
    emptyText?: string;
    class?: string;
  }

  let {
    label = 'Navigation',
    items = [],
    activeRootName = '',
    emptyText = 'No sections',
    class: className = '',
  }: Props = $props();
</script>

<nav class={className} aria-label={label} data-kind="split-navigation-rail">
  {#if items.length === 0}
    <p class="lite-muted">{emptyText}</p>
  {:else}
    <ul class="lite-chart-legend">
      {#each items as item (item.name)}
        <li data-active={item.name === activeRootName ? 'true' : 'false'}>
          {#if item.href}
            <a href={item.href} aria-current={item.name === activeRootName ? 'page' : undefined}>{item.label ?? item.name}</a>
          {:else}
            {item.label ?? item.name}
          {/if}
          {#if item.badge}<span class="lite-badge">{item.badge}</span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
</nav>