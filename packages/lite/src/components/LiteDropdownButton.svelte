<script lang="ts">
  export interface LiteDropdownItem {
    label: string;
    href?: string;
    disabled?: boolean;
    danger?: boolean;
  }

  interface Props {
    title?: string;
    label?: string;
    items?: LiteDropdownItem[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Actions',
    label = 'Actions',
    items = [],
    emptyText = 'No actions',
    class: className = '',
  }: Props = $props();
</script>

<section class={className} aria-label={title} data-kind="dropdown-button">
  <div class="lite-card-body">
    <strong>{label}</strong>
    {#if items.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <ul class="lite-chart-legend">
        {#each items as item (item.label)}
          <li>
            {#if item.href && !item.disabled}
              <a href={item.href}>{item.label}</a>
            {:else}
              <span class="lite-muted" data-disabled={item.disabled ? 'true' : 'false'}>{item.label}</span>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>