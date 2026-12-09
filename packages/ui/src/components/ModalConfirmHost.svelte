<script lang="ts">
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { useComponentConfig } from './component-config.js';
  import { useModalController, type ModalConfirmController } from './modal-confirm.svelte.js';

  let { controller }: { controller?: ModalConfirmController } = $props();

  const config = useComponentConfig();
  const fallbackController = useModalController();
  const activeController = $derived(controller ?? fallbackController);
  const baseZIndex = $derived(Number.isFinite(config.zIndex) ? config.zIndex : 1000);

  function mapVariant(kind: string): 'primary' | 'danger' | 'warning' | 'info' | 'success' {
    if (kind === 'error') return 'danger';
    if (kind === 'warning') return 'warning';
    if (kind === 'success') return 'success';
    if (kind === 'info') return 'info';
    return 'primary';
  }
</script>

{#each activeController.queue as current, idx (current.id)}
  <ConfirmDialog
    open={true}
    title={current.title}
    content={current.content}
    variant={mapVariant(current.kind)}
    showCancel={current.showCancel}
    zIndex={current.zIndex ?? (baseZIndex + idx * 10)}
    {...(current.okType !== undefined ? { okType: current.okType } : {})}
    {...(current.escToClose !== undefined ? { escToClose: current.escToClose } : {})}
    {...(current.error !== undefined ? { error: current.error } : {})}
    {...(current.okText !== undefined ? { okText: current.okText } : {})}
    {...(current.cancelText !== undefined ? { cancelText: current.cancelText } : {})}
    {...(current.closable !== undefined ? { closable: current.closable } : {})}
    {...(current.maskClosable !== undefined ? { maskClosable: current.maskClosable } : {})}
    {...(current.width !== undefined ? { width: current.width } : {})}
    {...(current.icon !== undefined ? { icon: current.icon } : {})}
    {...(current.okButtonProps !== undefined ? { okButtonProps: current.okButtonProps } : {})}
    {...(current.cancelButtonProps !== undefined ? { cancelButtonProps: current.cancelButtonProps } : {})}
    {...(current.footer !== undefined ? { footer: current.footer } : {})}
    {...(current.centered !== undefined ? { centered: current.centered } : {})}
    confirming={current.confirming}
    onconfirm={() => { void activeController.resolve(current.id, true); }}
    oncancel={() => { void activeController.resolve(current.id, false); }}
  />
{/each}
