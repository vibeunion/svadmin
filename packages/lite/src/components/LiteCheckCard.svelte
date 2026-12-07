<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    description?: string;
    checked?: boolean;
    value?: string;
    name?: string;
    disabled?: boolean;
    children?: Snippet;
    class?: string;
  }

  let {
    title = '',
    description = '',
    checked = false,
    value = '',
    name = 'check-card',
    disabled = false,
    children,
    class: className = '',
  }: Props = $props();
</script>

<label class="lite-card {className}" data-kind="check-card" data-checked={checked ? 'true' : 'false'}>
  <input type="checkbox" {name} {value} {checked} {disabled} />
  <span class="lite-card-body">
    <strong>{title}</strong>
    {#if description}<span class="lite-muted">{description}</span>{/if}
    {#if children}{@render children()}{/if}
  </span>
</label>