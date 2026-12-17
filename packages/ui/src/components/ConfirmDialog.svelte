<script lang="ts">
  import type { Snippet } from 'svelte';
  import * as AlertDialog from './ui/alert-dialog/index.js';
  import { Button } from './ui/button/index.js';
  import { Loader2, X, Info, CheckCircle2, AlertTriangle, XCircle } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configProvided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));

  type Props = {
    open?: boolean;
    title?: string | undefined;
    message?: string;
    content?: string | Snippet;
    confirmText?: string;
    okText?: string;
    cancelText?: string;
    alternateText?: string;
    alternateVariant?: 'outline' | 'secondary' | 'destructive' | 'ghost';
    variant?: 'primary' | 'danger' | 'warning' | 'info' | 'success';
    okType?: 'primary' | 'danger' | undefined;
    showCancel?: boolean;
    confirming?: boolean;
    loading?: boolean;
    confirmLoading?: boolean;
    confirmDisabled?: boolean;
    closable?: boolean | undefined;
    maskClosable?: boolean | undefined;
    escToClose?: boolean | undefined;
    zIndex?: number | undefined;
    afterClose?: (() => void) | undefined;
    width?: number | string | undefined;
    icon?: Snippet | undefined;
    okButtonProps?: Record<string, unknown> | undefined;
    cancelButtonProps?: Record<string, unknown> | undefined;
    footer?: Snippet | null | undefined;
    centered?: boolean | undefined;
    error?: string;
    children?: Snippet;
    onconfirm: () => void;
    onalternate?: (() => void) | undefined;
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
    alternateText,
    alternateVariant = 'secondary',
    variant = 'danger',
    okType,
    showCancel = true,
    confirming = false,
    loading,
    confirmLoading,
    confirmDisabled = false,
    closable = false,
    maskClosable = false,
    escToClose = true,
    zIndex,
    afterClose,
    width,
    icon,
    okButtonProps,
    cancelButtonProps,
    footer,
    centered = true,
    error = '',
    children,
    onconfirm,
    onalternate,
    oncancel,
  }: Props = $props();

  const variantMap = {
    primary: 'default' as const,
    danger: 'destructive' as const,
    warning: 'default' as const,
    info: 'default' as const,
    success: 'default' as const,
  };

  const defaultTitleByVariant = $derived.by(() => {
    const key = variant === 'danger' ? 'modal.error'
      : variant === 'warning' ? 'modal.warning'
        : variant === 'info' ? 'modal.info'
          : variant === 'success' ? 'modal.success'
            : 'common.confirmAction';
    return componentText(i18n, activeLocale, key, config.localeMessages);
  });
  const resolvedTitle = $derived(title ?? defaultTitleByVariant);
  const resolvedConfirmText = $derived(okText ?? confirmText ?? componentText(i18n, activeLocale, 'common.confirm', config.localeMessages));
  const resolvedCancelText = $derived(cancelText ?? componentText(i18n, activeLocale, 'common.cancel', config.localeMessages));
  const resolvedCloseText = $derived(componentText(i18n, activeLocale, 'common.close', config.localeMessages));
  const resolvedError = $derived(
    error === '__OP_FAILED__'
      ? componentText(i18n, activeLocale, 'common.error', config.localeMessages)
      : error,
  );
  const resolvedContent = $derived(content ?? message);
  const resolvedLoading = $derived(loading ?? confirmLoading ?? confirming);
  const contentInlineStyle = $derived.by(() => {
    const parts: string[] = [];
    if (zIndex !== undefined) {
      parts.push(`z-index: ${zIndex};`);
    }
    if (width !== undefined) {
      parts.push(`width: ${typeof width === 'number' ? `${width}px` : width}; max-width: calc(100vw - 2rem);`);
    }
    if (!centered) {
      parts.push('top: 64px; transform: translate(-50%, 0);');
    }
    return parts.join(' ') || undefined;
  });

  let wasOpen = $state(false);
  $effect(() => {
    if (open) {
      wasOpen = true;
    } else if (wasOpen) {
      wasOpen = false;
      afterClose?.();
    }
  });

  let closingFromConfirm = $state(false);

  function handleConfirm() {
    if (resolvedLoading || confirmDisabled) return;
    closingFromConfirm = true;
    onconfirm();
    queueMicrotask(() => {
      if (open) closingFromConfirm = false;
    });
  }

  function handleAlternate() {
    if (resolvedLoading || !onalternate) return;
    closingFromConfirm = true;
    onalternate();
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
  <AlertDialog.Content
    escapeKeydownBehavior={resolvedLoading || !escToClose ? 'ignore' : 'close'}
    interactOutsideBehavior={maskClosable && !resolvedLoading ? 'close' : 'ignore'}
    data-centered={centered ? 'true' : 'false'}
    style={contentInlineStyle}
  >
    {#if closable}
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        class="svadmin-confirm-dialog__close absolute top-2 end-2"
        aria-label={resolvedCloseText}
        disabled={resolvedLoading}
        onclick={() => { if (!resolvedLoading) oncancel(); }}
      >
        <X class="size-4" aria-hidden="true" />
      </Button>
    {/if}
    <AlertDialog.Header>
      <div class="flex items-start gap-2">
        {#if icon}
          <span class="mt-0.5 shrink-0" data-confirm-icon>{@render icon()}</span>
        {:else if variant === 'info'}
          <span class="mt-0.5 shrink-0 text-info" data-confirm-icon="info" aria-hidden="true"><Info class="size-4" /></span>
        {:else if variant === 'success'}
          <span class="mt-0.5 shrink-0 text-success" data-confirm-icon="success" aria-hidden="true"><CheckCircle2 class="size-4" /></span>
        {:else if variant === 'warning'}
          <span class="mt-0.5 shrink-0 text-warning" data-confirm-icon="warning" aria-hidden="true"><AlertTriangle class="size-4" /></span>
        {:else if variant === 'danger'}
          <span class="mt-0.5 shrink-0 text-destructive" data-confirm-icon="danger" aria-hidden="true"><XCircle class="size-4" /></span>
        {/if}
        <div class="min-w-0 flex-1">
          <AlertDialog.Title>{resolvedTitle}</AlertDialog.Title>
          <AlertDialog.Description>
            {#if typeof resolvedContent === 'string'}
              {resolvedContent}
            {:else if resolvedContent}
              {@render resolvedContent()}
            {/if}
          </AlertDialog.Description>
        </div>
      </div>
    </AlertDialog.Header>
    {#if children}
      <div class="svadmin-confirm-dialog__body">{@render children()}</div>
    {/if}
    {#if resolvedError}
      <p class="svadmin-confirm-dialog__error" role="alert">{resolvedError}</p>
    {/if}
    {#if footer !== null}
      <AlertDialog.Footer>
        {#if footer}
          {@render footer()}
        {:else}
          {#if showCancel}
            <AlertDialog.Cancel>
              {#snippet child({ props })}
                <Button
                  variant="outline"
                  {...props}
                  {...(cancelButtonProps ?? {})}
                  disabled={resolvedLoading || Boolean(cancelButtonProps?.['disabled'])}
                >
                  {resolvedCancelText}
                </Button>
              {/snippet}
            </AlertDialog.Cancel>
          {/if}
          {#if alternateText && onalternate}
            <Button
              type="button"
              variant={alternateVariant}
              disabled={resolvedLoading}
              onclick={handleAlternate}
            >
              {alternateText}
            </Button>
          {/if}
          <AlertDialog.Action>
            {#snippet child({ props })}
              <Button
                {...props}
                variant={okType === 'danger' ? 'destructive' : okType === 'primary' ? 'default' : variantMap[variant as keyof typeof variantMap]}
                status={variant === 'warning' ? 'warning' : variant === 'success' ? 'success' : (okType === 'danger' || variant === 'danger') ? 'danger' : 'normal'}
                {...(okButtonProps ?? {})}
                disabled={resolvedLoading || confirmDisabled || Boolean(okButtonProps?.['disabled'])}
                onclick={handleConfirm}
              >
                {#if resolvedLoading}
                  <Loader2 class="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
                {/if}
                {resolvedConfirmText}
              </Button>
            {/snippet}
          </AlertDialog.Action>
        {/if}
      </AlertDialog.Footer>
    {/if}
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
