<script lang="ts">
  import type { Snippet } from 'svelte';
  import * as Dialog from './ui/dialog/index.js';
  import { Button } from './ui/button/index.js';
  import { Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import {
    mergeSemanticClassNamesConfig,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';
  import { resolveOverlayMaskConfig, type OverlayMaskProp } from './use-modal.svelte.js';

  interface Props {
    id?: string | undefined;
    open?: boolean;
    visible?: boolean;
    title?: string | Snippet;
    okText?: string;
    cancelText?: string;
    confirmLoading?: boolean;
    loading?: boolean;
    okType?: 'primary' | 'danger';
    okButtonProps?: Record<string, unknown>;
    cancelButtonProps?: Record<string, unknown>;
    width?: number | string;
    size?: 'sm' | 'md' | 'lg';
    footer?: Snippet | null | false;
    draggable?: boolean;
    fullscreen?: boolean;
    fullscreenable?: boolean;
    maskClosable?: boolean;
    mask?: OverlayMaskProp;
    escToClose?: boolean;
    closedBy?: 'any' | 'closerequest' | 'none';
    closable?: boolean;
    destroyOnClose?: boolean;
    unmountOnExit?: boolean;
    centered?: boolean;
    top?: number | string;
    zIndex?: number;
    class?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Modal'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Modal'>> | undefined;
    children?: Snippet;
    onOk?:
      | ((event?: MouseEvent) => Promise<unknown>)
      | ((event?: MouseEvent) => void)
      | undefined;
    onok?:
      | ((event?: MouseEvent) => Promise<unknown>)
      | ((event?: MouseEvent) => void)
      | undefined;
    onCancel?: ((event?: MouseEvent | KeyboardEvent) => void) | undefined;
    oncancel?: ((event?: MouseEvent | KeyboardEvent) => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    onVisibleChange?: ((visible: boolean) => void) | undefined;
    afterOpen?: (() => void) | undefined;
    afterClose?: (() => void) | undefined;
  }

  let {
    id,
    open = $bindable(false),
    visible,
    title,
    okText,
    cancelText,
    confirmLoading = false,
    loading = false,
    okType = 'primary',
    okButtonProps,
    cancelButtonProps,
    width,
    size,
    footer,
    draggable = false,
    fullscreen = $bindable(false),
    fullscreenable = false,
    maskClosable,
    mask,
    escToClose,
    closedBy,
    closable,
    destroyOnClose,
    unmountOnExit,
    centered = true,
    top,
    zIndex,
    class: className = '',
    classNames,
    styles: slotStyles,
    children,
    onOk,
    onok,
    onCancel,
    oncancel,
    onOpenChange,
    onVisibleChange,
    afterOpen,
    afterClose,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(configActive ? config.locale : i18n.locale);
  const resolvedOkText = $derived(okText ?? componentText(i18n, effectiveLocale, 'common.confirm', config.localeMessages));
  const resolvedCancelText = $derived(cancelText ?? componentText(i18n, effectiveLocale, 'common.cancel', config.localeMessages));

  let pendingOk = $state(false);
  let closingFromOk = false;
  const isOkLoading = $derived(confirmLoading || pendingOk);
  const effectiveOpen = $derived(visible !== undefined ? visible : open);
  const effectiveDestroyOnClose = $derived(destroyOnClose ?? unmountOnExit);
  const maskCfg = $derived(
    resolveOverlayMaskConfig(
      mask ??
        (typeof config.componentDefaults?.Modal?.mask === 'boolean'
          ? config.componentDefaults.Modal.mask
          : undefined),
      maskClosable,
    ),
  );
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Modal',
      props: { open: effectiveOpen, size, loading, draggable, fullscreen, title, closable, mask: maskCfg.visible, blurred: maskCfg.blur },
      baseClasses: { body: 'svadmin-modal__body svadmin-dialog-body min-h-18 overflow-x-hidden overflow-y-auto', ...(maskCfg.blur ? { overlay: 'backdrop-blur-xs' } : {}) },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  const dialogClassNames = $derived.by(() => {
    if (!maskCfg.blur) return classNames;
    const merged = mergeSemanticClassNamesConfig(
      { Modal: classNames ?? {} },
      { Modal: { overlay: anatomy.classes.overlay } },
    )['Modal'];
    return merged;
  });

  function setModalOpen(next: boolean): void {
    open = next;
    onOpenChange?.(next);
    onVisibleChange?.(next);
  }

  function handleBitsOpenChange(next: boolean): void {
    if (!next && isOkLoading) return;
    if (!next && !closingFromOk) {
      onCancel?.();
      oncancel?.();
    }
    closingFromOk = false;
    setModalOpen(next);
  }

  async function handleOk(event: MouseEvent): Promise<void> {
    if (isOkLoading) return;
    const handler = onOk ?? onok;
    if (!handler) {
      closingFromOk = true;
      setModalOpen(false);
      return;
    }
    try {
      const res: unknown = handler(event);
      if (res !== null && typeof res === 'object' && 'then' in res && typeof (res as PromiseLike<unknown>).then === 'function') {
        pendingOk = true;
        await (res as PromiseLike<unknown>);
      }
      pendingOk = false;
      closingFromOk = true;
      setModalOpen(false);
    } catch {
      pendingOk = false;
    }
  }

  function handleCancel(event: MouseEvent): void {
    if (isOkLoading) return;
    closingFromOk = true;
    onCancel?.(event);
    oncancel?.(event);
    setModalOpen(false);
  }

  function attachInvokerTarget(node: HTMLElement): { destroy: () => void } {
    const onInvoker = (ev: Event): void => {
      const cmd =
        (ev as CustomEvent<{ command?: string }>).detail?.command ??
        (ev as Event & { command?: string }).command;
      if (cmd === 'show-modal' || cmd === 'show-popover') {
        setModalOpen(true);
      } else if (cmd === 'close' || cmd === 'request-close' || cmd === 'hide-popover') {
        if (!isOkLoading) setModalOpen(false);
      } else if (cmd === 'toggle-popover') {
        if (!isOkLoading) setModalOpen(!effectiveOpen);
      }
    };
    node.addEventListener('svadmin:invoker-command', onInvoker);
    node.addEventListener('command', onInvoker);
    return {
      destroy() {
        node.removeEventListener('svadmin:invoker-command', onInvoker);
        node.removeEventListener('command', onInvoker);
      },
    };
  }
</script>

{#if id}
  <span {id} hidden aria-hidden="true" data-svadmin-invoker-target="Modal" use:attachInvokerTarget></span>
{/if}

<Dialog.Root bind:open={() => effectiveOpen, handleBitsOpenChange}>
  <Dialog.Content
    data-svadmin-component="Modal"
    {width}
    {size}
    {loading}
    {draggable}
    bind:fullscreen
    {fullscreenable}
    maskClosable={isOkLoading ? false : maskCfg.maskClosable}
    mask={maskCfg.visible}
    escToClose={isOkLoading ? false : escToClose}
    closedBy={isOkLoading ? 'none' : closedBy}
    showCloseButton={closable}
    destroyOnClose={effectiveDestroyOnClose}
    alignCenter={centered}
    {top}
    {zIndex}
    {afterOpen}
    {afterClose}
    classNames={dialogClassNames}
    styles={slotStyles}
    class={cn('svadmin-modal', className)}
  >
    {#if title !== undefined}
      <Dialog.Header class={anatomy.classes.header} style={anatomy.styles.header}>
        <Dialog.Title>
          {#if typeof title === 'string'}
            {title}
          {:else}
            {@render title()}
          {/if}
        </Dialog.Title>
      </Dialog.Header>
    {/if}

    <div class={anatomy.classes.body} style={anatomy.styles.body}>
      {@render children?.()}
    </div>

    {#if footer !== null && footer !== false}
      <Dialog.Footer class={anatomy.classes.footer} style={anatomy.styles.footer}>
        {#if footer}
          {@render footer()}
        {:else}
          <Button
            type="button"
            variant="secondary"
            size="default"
            disabled={isOkLoading}
            onclick={handleCancel}
            {...cancelButtonProps}
          >
            {resolvedCancelText}
          </Button>
          <Button
            type="button"
            variant={okType === 'danger' ? 'destructive' : 'default'}
            size="default"
            disabled={isOkLoading}
            onclick={handleOk}
            {...okButtonProps}
          >
            {#if isOkLoading}
              <Loader2 class="size-3.5 animate-spin" aria-hidden="true" />
            {/if}
            {resolvedOkText}
          </Button>
        {/if}
      </Dialog.Footer>
    {/if}
  </Dialog.Content>
</Dialog.Root>
