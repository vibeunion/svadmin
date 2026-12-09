<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import { Textarea } from './ui/textarea/index.js';

  type Props = ComponentProps<typeof Textarea>;

  let {
    ref = $bindable(null),
    value = $bindable(),
    ...restProps
  }: Props = $props();
</script>

<Textarea {...restProps} bind:ref bind:value />
