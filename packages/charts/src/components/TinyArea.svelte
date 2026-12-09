<script lang="ts">
  import TinySparkline from './TinySparkline.svelte';
  let { data = [], width = 140, height = 36, color = 'var(--primary)', strokeWidth = 1.75, class: className = '' }: {
    data?: number[]; width?: number; height?: number; color?: string; strokeWidth?: number; class?: string;
  } = $props();
</script>

<TinySparkline variant="area" componentName="TinyArea" {data} {width} {height} {color} {strokeWidth} class={className} />
