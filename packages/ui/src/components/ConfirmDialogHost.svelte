<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { useConfirmDialogController } from '../confirm-dialog.svelte.js';

  const i18n = useTranslation();
  const controller = useConfirmDialogController();
  const current = $derived(controller.current);

  let loading = $state(false);
  let error = $state('');
  let lastRequestId = $state<number | null>(null);

  $effect(() => {
    const nextId = current?.id ?? null;
    if (nextId !== lastRequestId) {
      lastRequestId = nextId;
      loading = false;
      error = '';
    }
  });

  async function handleConfirm() {
    const req = current;
    if (!req || loading) return;
    if (!req.onConfirm) {
      controller.resolveCurrent();
      return;
    }
    loading = true;
    error = '';
    try {
      await req.onConfirm();
      if (controller.current?.id === req.id) {
        loading = false;
        controller.resolveCurrent();
      }
    } catch (err) {
      if (controller.current?.id === req.id) {
        loading = false;
        error = err instanceof Error && err.message ? err.message : i18n.t('common.operationFailed');
      }
    }
  }

  function handleCancel() {
    if (loading) return;
    controller.cancelCurrent();
  }
</script>

{#if current}
  <ConfirmDialog
    open={true}
    {loading}
    {error}
    {...definedOptions({
      title: current.title,
      message: current.message,
      content: current.content,
      confirmText: current.confirmText,
      okText: current.okText,
      cancelText: current.cancelText,
      variant: current.variant,
    })}
    onconfirm={handleConfirm}
    oncancel={handleCancel}
  />
{/if}
