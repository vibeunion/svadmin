<script lang="ts">
  import TinySparkline from './TinySparkline.svelte';
  let {
    percent = 0.65,
    size = 48,
    color = 'var(--primary)',
    strokeWidth = 2.5,
    loading = false,
    error = null,
    empty = false,
    emptyText,
    onretry,
    locale,
    class: className = '',
  }: {
    percent?: number | undefined;
    size?: number | undefined;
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

<TinySparkline variant="ring" componentName="RingProgress" {percent} width={size} height={size} {color} {strokeWidth} {loading} {error} {empty} {emptyText} {onretry} {locale} class={className} />
