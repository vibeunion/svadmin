<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label?: string;
    name?: string;
    direction?: 'horizontal' | 'vertical';
    children?: Snippet;
    class?: string;
  }

  let {
    label = 'Field set',
    name = '',
    direction = 'vertical',
    children,
    class: className = '',
  }: Props = $props();
</script>

<fieldset class={className} data-kind="pro-form-fieldset" data-direction={direction} data-name={name || undefined} style:border="0" style:margin="0" style:padding="0">
  <legend>{label}</legend>
  <div data-direction={direction} style:display={direction === 'horizontal' ? 'flex' : 'block'}>
    {#if children}{@render children()}{/if}
  </div>
</fieldset>