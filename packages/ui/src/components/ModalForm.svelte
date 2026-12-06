<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import * as Dialog from './ui/dialog/index.js';
  import { Button } from './ui/button/index.js';
  import { Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './ConfigProvider.svelte';
  import { componentText } from './component-messages.js';
  import FeedbackNotice from './content/FeedbackNotice.svelte';
  import SchemaDialogFormBody from './SchemaDialogFormBody.svelte';

  interface Props {
    open?: boolean;
    visible?: boolean;
    defaultOpen?: boolean;
    defaultVisible?: boolean;
    title: string;
    description?: string;
    triggerText?: string;
    triggerVariant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive';
    triggerSize?: 'default' | 'sm' | 'lg' | 'icon';
    submitText?: string;
    okText?: string;
    cancelText?: string;
    showSaveAndContinue?: boolean;
    saveAndContinueText?: string;
    resetOnOpen?: boolean;
    autoFocusFirst?: boolean;
    resourceName?: string;
    action?: 'create' | 'edit';
    recordId?: string | number | undefined;
    schemaColumns?: 1 | 2 | 3 | 4;
    onFormSuccess?: (() => void) | undefined;
    widthClass?: string;
    width?: number | string;
    size?: 'sm' | 'md' | 'lg';
    maskClosable?: boolean;
    draggable?: boolean;
    fullscreenable?: boolean;
    fullscreen?: boolean;
    isSubmitting?: boolean;
    confirmLoading?: boolean;
    disabled?: boolean;
    destroyOnClose?: boolean;
    footer?: Snippet | false;
    onsubmit?: (() => void | Promise<void>) | undefined;
    onOk?: (() => void | Promise<void>) | undefined;
    onSaveAndContinue?: (() => void | Promise<void>) | undefined;
    onReset?: (() => void) | undefined;
    oncancel?: (() => void) | undefined;
    onCancel?: (() => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    onVisibleChange?: ((visible: boolean) => void) | undefined;
    class?: string;
    triggerSnippet?: Snippet;
    children?: Snippet;
  }

  let {
    defaultOpen,
    defaultVisible,
    open = $bindable(defaultVisible ?? defaultOpen ?? false),
    visible = $bindable(undefined),
    title,
    description,
    triggerText = 'Open Form',
    triggerVariant = 'default',
    triggerSize = 'sm',
    submitText,
    okText,
    cancelText,
    showSaveAndContinue = false,
    saveAndContinueText,
    resetOnOpen = false,
    autoFocusFirst = false,
    resourceName,
    action = 'create',
    recordId,
    schemaColumns = 1,
    onFormSuccess,
    widthClass = '',
    width,
    size: sizeProp,
    maskClosable: maskClosableProp,
    draggable = false,
    fullscreenable = false,
    fullscreen = $bindable(false),
    isSubmitting = false,
    confirmLoading = false,
    disabled = false,
    destroyOnClose: destroyOnCloseProp,
    footer,
    onsubmit,
    onOk,
    onSaveAndContinue,
    onReset,
    oncancel,
    onCancel,
    onOpenChange,
    onVisibleChange,
    class: className = '',
    triggerSnippet,
    children,
  }: Props = $props();

  $effect(() => {
    if (visible !== undefined && visible !== open) {
      open = visible;
    }
  });

  const config = useComponentConfig();
  const modalDefaults = $derived(config.componentDefaults['Modal'] ?? {});
  const size = $derived(sizeProp ?? modalDefaults.size ?? 'md');
  const maskClosable = $derived(maskClosableProp ?? modalDefaults.maskClosable ?? false);
  const destroyOnClose = $derived(destroyOnCloseProp ?? modalDefaults.destroyOnClose ?? false);
  const configActive = hasComponentConfig();
  const i18n = useTranslation();
  const effectiveLocale = $derived(configActive ? config.locale : i18n.locale);
  const effectiveSubmit = $derived(onOk ?? onsubmit);
  const effectiveCancel = $derived(onCancel ?? oncancel);
  const effectiveSubmitText = $derived(okText ?? submitText ?? componentText(i18n, effectiveLocale, 'common.confirm', config.localeMessages));
  const effectiveCancelText = $derived(cancelText ?? componentText(i18n, effectiveLocale, 'common.cancel', config.localeMessages));
  const effectiveSaveAndContinueText = $derived(saveAndContinueText ?? componentText(i18n, effectiveLocale, 'form.saveAndContinue', config.localeMessages));
  const hasSaveAndContinue = $derived(showSaveAndContinue || onSaveAndContinue !== undefined);
  let loading = $state(false);
  const busy = $derived(loading || isSubmitting || confirmLoading);

  const widthStyle = $derived(
    typeof width === 'number'
      ? `width: ${width}px; max-width: calc(100vw - 2rem);`
      : typeof width === 'string' && (width.includes('px') || width.includes('%') || width.includes('rem'))
        ? `width: ${width}; max-width: calc(100vw - 2rem);`
        : undefined
  );
  let submitError = $state('');
  let round = 0;
  let nextRequestId = 0;
  let activeRequest: { id: number; round: number; onsubmit?: Props['onsubmit']; keepOpen?: boolean } | undefined;
  let formElement = $state<HTMLFormElement | undefined>(undefined);
  let destroyed = false;

  let lastOpen: boolean | undefined = undefined;
  let lastOnsubmit: Props['onsubmit'];
  let hasLastOnsubmit = false;
  function resetRequestState() {
    round += 1;
    activeRequest = undefined;
    loading = false;
    submitError = '';
  }

  function focusFirstField() {
    if (!autoFocusFirst || destroyed || !open) return;
    queueMicrotask(() => {
      if (destroyed || !open || !formElement) return;
      const target = formElement.querySelector<HTMLElement>(
        'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
      );
      target?.focus();
    });
  }

  $effect(() => {
    if (open === lastOpen) return;
    const opening = open && lastOpen === false;
    lastOpen = open;
    resetRequestState();
    if (opening || open) {
      if (resetOnOpen) {
        onReset?.();
        formElement?.reset();
      }
      focusFirstField();
    }
  });

  $effect(() => {
    const handler = effectiveSubmit;
    if (!hasLastOnsubmit) {
      hasLastOnsubmit = true;
      lastOnsubmit = handler;
      return;
    }
    if (handler === lastOnsubmit) return;
    lastOnsubmit = handler;
    resetRequestState();
  });

  onDestroy(() => {
    destroyed = true;
    formElement = undefined;
    resetRequestState();
  });

  function isCurrentRequest(token: { id: number; round: number; onsubmit?: Props['onsubmit']; keepOpen?: boolean }) {
    const expected = token.keepOpen ? (onSaveAndContinue ?? effectiveSubmit) : effectiveSubmit;
    return !destroyed && activeRequest === token && token.round === round && token.onsubmit === expected;
  }

  function closeForm() {
    loading = false;
    if (visible !== undefined) {
      visible = false;
    }
    open = false;
    onOpenChange?.(false);
    onVisibleChange?.(false);
  }

  function handleOpenChange(next: boolean) {
    if (next) {
      if (visible !== undefined) visible = true;
      open = true;
      onOpenChange?.(true);
      onVisibleChange?.(true);
      return;
    }
    if (busy) {
      if (visible !== undefined) visible = true;
      open = true;
      return;
    }
    if (visible !== undefined) visible = false;
    open = false;
    onOpenChange?.(false);
    onVisibleChange?.(false);
  }

  async function runSubmit(handler: Props['onsubmit'], keepOpen: boolean) {
    if (!open || destroyed || disabled || busy) return;
    const token = { id: ++nextRequestId, round, onsubmit: handler, keepOpen };
    activeRequest = token;
    loading = true;
    submitError = '';
    try {
      await handler?.();
      if (!isCurrentRequest(token)) return;
      if (keepOpen) {
        onReset?.();
        formElement?.reset();
        focusFirstField();
      } else {
        closeForm();
      }
    } catch {
      if (!isCurrentRequest(token)) return;
      // 失败原因用固定文案，不把异常原文写进界面。
      submitError = i18n.t('common.submitRejected');
    } finally {
      if (activeRequest === token) {
        activeRequest = undefined;
        loading = false;
      }
    }
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (e.currentTarget !== formElement) return;
    await runSubmit(effectiveSubmit, false);
  }

  async function handleSaveAndContinue() {
    await runSubmit(onSaveAndContinue ?? effectiveSubmit, true);
  }

  function handleCancel() {
    if (busy) return;
    effectiveCancel?.();
    closeForm();
  }
</script>

<Dialog.Root bind:open onOpenChange={handleOpenChange}>
  {#if triggerSnippet}
    <Dialog.Trigger>
      {#snippet child({ props })}
        <div {...props} class="inline-flex">
          {@render triggerSnippet()}
        </div>
      {/snippet}
    </Dialog.Trigger>
  {:else if triggerText}
    <Dialog.Trigger>
      {#snippet child({ props })}
        <Button {...props} variant={triggerVariant} size={triggerSize} {disabled}>
          {triggerText}
        </Button>
      {/snippet}
    </Dialog.Trigger>
  {/if}

  <Dialog.Content closeOnOverlayClick={maskClosable} {size} loading={busy} {draggable} {fullscreenable} bind:fullscreen class={cn('svadmin-dialog-form', widthClass, className)} style={widthStyle}>
    {#if resourceName && !children}
      <div class="svadmin-dialog-form__body">
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          {#if description}
            <Dialog.Description>{description}</Dialog.Description>
          {/if}
        </Dialog.Header>
        <div class="svadmin-dialog-body">
          {#if !destroyOnClose || open}
            <SchemaDialogFormBody
              {resourceName}
              {action}
              {recordId}
              {schemaColumns}
              showSaveAndContinue={hasSaveAndContinue}
              saveAndContinueText={effectiveSaveAndContinueText}
              cancelText={effectiveCancelText}
              submitText={effectiveSubmitText}
              {disabled}
              onCancel={handleCancel}
              onCloseSuccess={closeForm}
              {onReset}
              {onFormSuccess}
            />
          {/if}
        </div>
      </div>
    {:else}
      <form bind:this={formElement} onsubmit={handleSubmit} aria-busy={busy} class="svadmin-dialog-form__body">
        <Dialog.Header>
          <Dialog.Title>{title}</Dialog.Title>
          {#if description}
            <Dialog.Description>{description}</Dialog.Description>
          {/if}
        </Dialog.Header>

        <div class="svadmin-dialog-body">
          {#if submitError}
            <FeedbackNotice tone="danger" message={submitError} />
          {/if}
          {#if !destroyOnClose || open}
            {#if children}
              {@render children()}
            {/if}
          {/if}
        </div>

        {#if footer !== false}
          <Dialog.Footer class="gap-2 pt-2 border-t border-border/50">
            {#if footer}
              {@render footer()}
            {:else}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onclick={handleCancel}
              >
                {effectiveCancelText}
              </Button>
              {#if hasSaveAndContinue}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  data-svadmin-save-and-continue="true"
                  disabled={busy || disabled}
                  onclick={handleSaveAndContinue}
                >
                  {effectiveSaveAndContinueText}
                </Button>
              {/if}
              <Button
                type="submit"
                size="sm"
                disabled={busy || disabled}
                class="gap-1.5 min-w-20"
              >
                {#if busy}
                  <Loader2 class="h-4 w-4 animate-spin" />
                {/if}
                {effectiveSubmitText}
              </Button>
            {/if}
          </Dialog.Footer>
        {/if}
      </form>
    {/if}
  </Dialog.Content>
</Dialog.Root>
