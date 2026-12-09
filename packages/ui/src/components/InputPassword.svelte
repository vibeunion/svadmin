<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte';
  import PasswordInput from './PasswordInput.svelte';

  type PasswordInputProps = ComponentProps<typeof PasswordInput>;
  type Props = Omit<PasswordInputProps, 'id' | 'visibility'> & {
    id?: string | undefined;
    visibility?: boolean | undefined;
  };

  const uid = $props.id();
  let {
    id = `svadmin-input-password-${uid}`,
    defaultValue = '',
    value = $bindable(untrack(() => defaultValue)),
    visibility = $bindable<boolean | undefined>(undefined),
    ...restProps
  }: Props = $props();
</script>

{#if visibility !== undefined}
  <PasswordInput {...restProps} {id} {defaultValue} bind:value bind:visibility />
{:else}
  <PasswordInput {...restProps} {id} {defaultValue} bind:value />
{/if}
