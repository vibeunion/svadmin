<script lang="ts">
  import TinySparkline from './TinySparkline.svelte';
  let { percent = 0.65, size = 48, color = 'var(--primary)', strokeWidth = 2.5, class: className = '' }: {
    percent?: number; size?: number; color?: string; strokeWidth?: number; class?: string;
  } = $props();
</script>

<TinySparkline variant="ring" componentName="RingProgress" {percent} width={size} height={size} {color} {strokeWidth} class={className} />
