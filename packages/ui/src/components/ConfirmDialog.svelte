<script lang="ts">
  import type { Snippet } from 'svelte';
  import * as AlertDialog from './ui/alert-dialog/index.js';
  import { Button } from './ui/button/index.js';
  import { Loader2 } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';

  const i18n = useTranslation();

  type Props = {
    open?: boolean;
    title?: string;
    message?: string;
    content?: string | Snippet;
    confirmText?: string;
    okText?: string;
    cancelText?: string;
    variant?: 'primary' | 'danger' | 'warning' | 'info' | 'success';
    showCancel?: boolean;
    confirming?: boolean;
    loading?: boolean;
    confirmLoading?: boolean;
    confirmDisabled?: boolean;
    error?: string;
    children?: Snippet;
    onconfirm: () => void;
    oncancel: () => void;
  };

  let {
    open = $bindable(false),
    title,
    message = '',
    content,
    confirmText,
    okText,
    cancelText,
    variant = 'danger',
    showCancel = true,
    confirming = false,
    loading,
    confirmLoading,
    confirmDisabled = false,
    error = '',
    children,
    onconfirm,
    oncancel,
  }: Props = $props();

  const variantMap = {
    primary: 'default' as const,
    danger: 'destructive' as const,
    warning: 'default' as const,
    info: 'default' as const,
    success: 'default' as const,
  };

  const resolvedTitle = $derived(title ?? i18n.t('common.confirmAction'));
  const resolvedConfirmText = $derived(okText ?? confirmText ?? i18n.t('common.confirm'));
  const resolvedCancelText = $derived(cancelText ?? i18n.t('common.cancel'));
  const resolvedContent = $derived(content ?? message);
  const resolvedLoading = $derived(loading ?? confirmLoading ?? confirming);

  let closingFromConfirm = $state(false);

  function handleConfirm() {
    if (resolvedLoading || confirmDisabled) return;
    closingFromConfirm = true;
    onconfirm();
    queueMicrotask(() => {
      if (open) closingFromConfirm = false;
    });
  }

  function handleOpenChange(v: boolean) {
    if (!v && resolvedLoading) {
      open = true;
      return;
    }
    if (!v && !closingFromConfirm) {
      oncancel();
    }
    if (!v) closingFromConfirm = false;
  }
</script>

<AlertDialog.Root bind:open onOpenChange={handleOpenChange}>
  <AlertDialog.Content escapeKeydownBehavior={resolvedLoading ? 'ignore' : 'close'}>
    <AlertDialog.Header>
      <AlertDialog.Title>{resolvedTitle}</AlertDialog.Title>
      <AlertDialog.Description>
        {#if typeof resolvedContent === 'string'}
          {resolvedContent}
        {:else if resolvedContent}
          {@render resolvedContent()}
        {/if}
      </AlertDialog.Description>
    </AlertDialog.Header>
    {#if children}
      <div class="svadmin-confirm-dialog__body">{@render children()}</div>
    {/if}
    {#if error}
      <p class="svadmin-confirm-dialog__error" role="alert">{error}</p>
    {/if}
    <AlertDialog.Footer>
      {#if showCancel}
        <AlertDialog.Cancel>
          {#snippet child({ props })}
            <Button variant="outline" {...props} disabled={resolvedLoading}>
              {resolvedCancelText}
            </Button>
          {/snippet}
        </AlertDialog.Cancel>
      {/if}
      <AlertDialog.Action>
        {#snippet child({ props })}
          <Button
            {...props}
            variant={variantMap[variant as keyof typeof variantMap]}
            status={variant === 'warning' ? 'warning' : variant === 'success' ? 'success' : variant === 'danger' ? 'danger' : 'normal'}
            disabled={resolvedLoading || confirmDisabled}
            onclick={handleConfirm}
          >
            {#if resolvedLoading}
              <Loader2 class="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            {/if}
            {resolvedConfirmText}
          </Button>
        {/snippet}
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>

<style>
  .svadmin-confirm-dialog__body {
    padding: 0.75rem 1.5rem 0;
  }

  .svadmin-confirm-dialog__error {
    margin: 0;
    padding: 0.5rem 1.5rem 0;
    color: var(--destructive);
    font-size: 0.875rem;
    line-height: 1.4;
  }
</style>
