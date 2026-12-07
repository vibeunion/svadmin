<script lang="ts">
  interface Props {
    title?: string;
    description?: string;
    level?: 2 | 3 | 4;
    class?: string;
  }

  let { title = '', description = '', level = 3, class: className = '' }: Props = $props();
</script>

<header class={className} data-kind="section-header">
  {#if level === 2}
    <h2>{title}</h2>
  {:else if level === 4}
    <h4>{title}</h4>
  {:else}
    <h3>{title}</h3>
  {/if}
  {#if description}<p class="lite-muted">{description}</p>{/if}
</header>