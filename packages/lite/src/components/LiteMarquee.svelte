<script lang="ts">
  interface Props {
    title?: string;
    items?: string[];
    text?: string;
    speed?: number;
    class?: string;
  }

  let { title = 'Marquee', items = [], text = '', speed = 20, class: className = '' }: Props = $props();

  const segments = $derived(items.length > 0 ? items : text ? [text] : []);
</script>

<section class={className} aria-label={title} data-kind="marquee" data-speed={speed}>
  {#if segments.length === 0}
    <p class="lite-muted">No content</p>
  {:else}
    <ul class="lite-chart-legend">
      {#each segments as segment (segment)}<li>{segment}</li>{/each}
    </ul>
  {/if}
</section>