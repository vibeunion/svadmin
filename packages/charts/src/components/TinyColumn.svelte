<script lang="ts">
  import TinySparkline from './TinySparkline.svelte';
  let { data = [], width = 140, height = 36, color = 'var(--primary)', class: className = '' }: {
    data?: number[]; width?: number; height?: number; color?: string; class?: string;
  } = $props();
</script>

<TinySparkline variant="column" componentName="TinyColumn" {data} {width} {height} {color} class={className} />
