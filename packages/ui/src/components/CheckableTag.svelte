<script lang="ts">
  import type { Snippet } from 'svelte';
  import Tag from './Tag.svelte';

  let {
    checked = $bindable(false),
    disabled = false,
    size = 'default',
    class: className = '',
    children,
    onchange,
  }: {
    checked?: boolean;
    disabled?: boolean;
    size?: 'mini' | 'small' | 'default' | 'large' | 'compact';
    class?: string;
    children?: Snippet;
    onchange?: ((checked: boolean) => void) | undefined;
  } = $props();
</script>

<span class="inline-block" data-svadmin-component="CheckableTag" data-checked={checked ? 'true' : 'false'}>
  <Tag
    checkable={true}
    {checked}
    {disabled}
    {size}
    class={className}
    onchange={(next: boolean) => {
      checked = next;
      onchange?.(next);
    }}
  >
    {@render children?.()}
  </Tag>
</span>
