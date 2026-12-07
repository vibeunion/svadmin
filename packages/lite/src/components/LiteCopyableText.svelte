<script lang="ts">
  interface Props {
    title?: string;
    value?: string;
    label?: string;
    href?: string;
    class?: string;
  }

  let {
    title = 'Copyable text',
    value = '',
    label = '',
    href = '',
    class: className = '',
  }: Props = $props();
</script>

<section class={className} aria-label={title} data-kind="copyable-text">
  <p>
    {#if label}<span class="lite-muted">{label}: </span>{/if}
    <code>{value || '—'}</code>
    {#if href}<a class="lite-btn" {href}>open</a>{/if}
  </p>
</section>