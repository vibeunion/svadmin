<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    subTitle?: string;
    columns?: number;
    class?: string;
    children?: Snippet;
  }

  let { title, subTitle, columns = 2, class: className = '', children }: Props = $props();
</script>

<fieldset
  class="lite-pro-form-group {className}"
  data-svadmin-component="LiteProFormGroup"
  data-columns={columns}
  style="border:1px solid #E5E6EB;border-radius:4px;padding:12px 16px;margin:0 0 16px;"
>
  {#if title}
    <legend style="font-size:14px;font-weight:600;padding:0 6px;">
      {title}{#if subTitle}<span style="margin-left:8px;font-size:12px;font-weight:400;color:#86909C;">{subTitle}</span>{/if}
    </legend>
  {/if}
  <div class="lite-pro-form-group__body">
    {@render children?.()}
  </div>
</fieldset>
