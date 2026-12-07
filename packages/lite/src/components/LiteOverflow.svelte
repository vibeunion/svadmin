<script lang="ts">
  interface Props {
    title?: string;
    items?: string[];
    max?: number;
    moreLabel?: string;
    class?: string;
  }

  let {
    title = 'Overflow',
    items = [],
    max = 3,
    moreLabel = 'more',
    class: className = '',
  }: Props = $props();

  const visible = $derived(items.slice(0, Math.max(0, max)));
  const hidden = $derived(Math.max(0, items.length - visible.length));
</script>

<section class={className} aria-label={title} data-kind="overflow">
  <ul class="lite-chart-legend">
    {#each visible as item, index (item + index)}<li>{item}</li>{/each}
  </ul>
  {#if hidden > 0}<span class="lite-badge">+{hidden} {moreLabel}</span>{/if}
</section>