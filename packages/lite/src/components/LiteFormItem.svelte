<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label?: string;
    name?: string;
    required?: boolean;
    help?: string;
    error?: string;
    children?: Snippet;
    class?: string;
  }

  let {
    label = '',
    name = '',
    required = false,
    help = '',
    error = '',
    children,
    class: className = '',
  }: Props = $props();
</script>

<div class="lite-form-group {className}" data-kind="form-item" data-status={error ? 'error' : 'default'}>
  {#if label}<label for={name || undefined}>{label}{#if required}<span class="required">*</span>{/if}</label>{/if}
  {#if children}{@render children()}{/if}
  {#if help}<p class="lite-muted">{help}</p>{/if}
  {#if error}<div class="lite-error-text">{error}</div>{/if}
</div>