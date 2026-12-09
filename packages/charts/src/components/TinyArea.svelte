<script lang="ts">
  import TinySparkline from './TinySparkline.svelte';
  let {
    data = [],
    width = 140,
    height = 36,
    color = 'var(--primary)',
    strokeWidth = 1.75,
    loading = false,
    error = null,
    empty = false,
    emptyText,
    onretry,
    locale,
    class: className = '',
  }: {
    data?: number[] | undefined;
    width?: number | undefined;
    height?: number | undefined;
    color?: string | undefined;
    strokeWidth?: number | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    onretry?: (() => void) | undefined;
    locale?: string | undefined;
    class?: string | undefined;
  } = $props();
</script>

<TinySparkline variant="area" componentName="TinyArea" {data} {width} {height} {color} {strokeWidth} {loading} {error} {empty} {emptyText} {onretry} {locale} class={className} />
