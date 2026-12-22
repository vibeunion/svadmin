<script lang="ts">
  import Modal from './Modal.svelte';
  import type { ImperativeModalController } from './use-modal.svelte.js';

  interface Props {
    controller: ImperativeModalController;
  }

  let { controller }: Props = $props();
</script>

{#each controller.items as item (item.key)}
  <Modal
    open={true}
    title={item.title}
    okType={item.tone === 'danger' ? 'danger' : 'primary'}
    {...(item.okText !== undefined ? { okText: item.okText } : {})}
    {...(item.cancelText !== undefined ? { cancelText: item.cancelText } : {})}
    {...(item.mask !== undefined ? { mask: item.mask } : {})}
    draggable={item.draggable ?? false}
    {...(item.showCancel === false ? { cancelButtonProps: { hidden: true, style: 'display:none;' } } : {})}
    onOk={async () => {
      await item.onOk?.();
      controller.settle(item.key, true);
    }}
    onCancel={() => controller.settle(item.key, false)}
  >
    {#if item.content}
      <p data-testid="modal-context-holder-body" class="text-sm text-muted-foreground">{item.content}</p>
    {/if}
  </Modal>
{/each}
