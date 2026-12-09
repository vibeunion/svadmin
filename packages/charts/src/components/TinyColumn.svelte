<script lang="ts">
  import TinySparkline from './TinySparkline.svelte';
  let {
    data = [],
    width = 140,
    height = 36,
    color = 'var(--primary)',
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
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    onretry?: (() => void) | undefined;
    locale?: string | undefined;
    class?: string | undefined;
  } = $props();
</script>

<TinySparkline variant="column" componentName="TinyColumn" {data} {width} {height} {color} {loading} {error} {empty} {emptyText} {onretry} {locale} class={className} />
