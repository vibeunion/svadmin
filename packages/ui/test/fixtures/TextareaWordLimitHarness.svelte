<script lang="ts">
  import Textarea from "../../src/components/ui/textarea/textarea.svelte";

  let {
    value = $bindable(""),
    maxLength,
    maxlength,
    showWordLimit = true,
    allowClear = true,
    clearLabel,
  }: {
    value?: string;
    maxLength?: number | undefined;
    maxlength?: number | undefined;
    showWordLimit?: boolean;
    allowClear?: boolean;
    clearLabel?: string | undefined;
  } = $props();
</script>

<Textarea bind:value {maxLength} {maxlength} {showWordLimit} {allowClear} {clearLabel} />
