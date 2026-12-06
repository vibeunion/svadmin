<script lang="ts">
  import ModalForm from '../../src/components/ModalForm.svelte';
  import DrawerForm from '../../src/components/DrawerForm.svelte';

  interface Props {
    mode?: 'modal' | 'drawer';
    open?: boolean;
    showSaveAndContinue?: boolean;
    resetOnOpen?: boolean;
    autoFocusFirst?: boolean;
    onsubmit?: () => void | Promise<void>;
    onSaveAndContinue?: () => void | Promise<void>;
    onReset?: () => void;
  }

  let {
    mode = 'modal',
    open = $bindable(true),
    showSaveAndContinue = true,
    resetOnOpen = true,
    autoFocusFirst = true,
    onsubmit,
    onSaveAndContinue,
    onReset,
  }: Props = $props();
</script>

{#if mode === 'modal'}
  <ModalForm
    bind:open
    title="Quick Create Modal"
    {showSaveAndContinue}
    {resetOnOpen}
    {autoFocusFirst}
    {onsubmit}
    {onSaveAndContinue}
    {onReset}
  >
    <input type="text" data-testid="first-modal-input" placeholder="Name" />
  </ModalForm>
{:else}
  <DrawerForm
    bind:open
    title="Quick Create Drawer"
    {showSaveAndContinue}
    {resetOnOpen}
    {autoFocusFirst}
    {onsubmit}
    {onSaveAndContinue}
    {onReset}
  >
    <input type="text" data-testid="first-drawer-input" placeholder="Title" />
  </DrawerForm>
{/if}
