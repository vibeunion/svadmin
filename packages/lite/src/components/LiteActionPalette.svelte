<script lang="ts">
  interface ActionEntry {
    id: string;
    label: string;
    shortcut?: string;
    href?: string;
  }

  let {
    title = 'Available Commands',
    actions = [],
    class: className = '',
  }: {
    title?: string;
    actions?: ActionEntry[];
    class?: string;
  } = $props();
</script>

<section class="lite-card lite-action-palette {className}" data-svadmin-component="LiteActionPalette" style="padding: 16px;">
  <h3 style="margin:0 0 10px;font-size:14px;">{title}</h3>
  <ul style="margin:0;padding:0;list-style:none;">
    {#each actions as action (action.id)}
      <li style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        {#if action.href}
          <a href={action.href}>{action.label}</a>
        {:else}
          <span>{action.label}</span>
        {/if}
        {#if action.shortcut}<kbd>{action.shortcut}</kbd>{/if}
      </li>
    {/each}
  </ul>
</section>
