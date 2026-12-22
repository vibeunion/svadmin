<script lang="ts">
  import type { Snippet } from 'svelte';
  import * as Sheet from './ui/sheet/index.js';
  import { Button } from './ui/button/index.js';
  import { Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import {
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
    placement?: 'left' | 'right' | 'top' | 'bottom';
    side?: 'left' | 'right' | 'top' | 'bottom';
    width?: number | string;
    height?: number | string;
    footer?: Snippet | null | false;
    extra?: Snippet;
    okText?: string;
    cancelText?: string;
    confirmLoading?: boolean;
    loading?: boolean;
    okType?: 'primary' | 'danger';
    okButtonProps?: Record<string, unknown>;
    cancelButtonProps?: Record<string, unknown>;
    maskClosable?: boolean;
    mask?: OverlayMaskProp;
    escToClose?: boolean;
    closedBy?: 'any' | 'closerequest' | 'none';
    closable?: boolean;
    destroyOnClose?: boolean;
    unmountOnExit?: boolean;
    resizable?: boolean;
    push?: boolean | { distance?: number; scaleStep?: number };
    zIndex?: number;
    getContainer?: HTMLElement | string | (() => HTMLElement | string | null | undefined);
    class?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Drawer'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Drawer'>> | undefined;
    children?: Snippet;
    onOk?:
      | ((event?: MouseEvent) => Promise<unknown>)
      | ((event?: MouseEvent) => void)
      | undefined;
    onok?:
      | ((event?: MouseEvent) => Promise<unknown>)
      | ((event?: MouseEvent) => void)
      | undefined;
    onCancel?: (() => void) | undefined;
    oncancel?: (() => void) | undefined;
    onClose?: (() => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    onVisibleChange?: ((visible: boolean) => void) | undefined;
    afterOpenChange?: ((open: boolean) => void) | undefined;
  }

  let {
    id,
    open = $bindable(false),
    visible,
    title,
    placement,
    side,
    width,
    height,
    footer,
    extra,
    okText,
    cancelText,
    confirmLoading = false,
    loading = false,
    okType = 'primary',
    okButtonProps,
    cancelButtonProps,
    maskClosable,
    mask,
    escToClose,
    closedBy,
    closable,
    destroyOnClose,
    unmountOnExit,
    resizable,
    push,
    zIndex,
    getContainer,
    class: className = '',
    classNames,
    styles: slotStyles,
    children,
    onOk,
    onok,
    onCancel,
    oncancel,
    onClose,
    onOpenChange,
    onVisibleChange,
    afterOpenChange,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(configActive ? config.locale : i18n.locale);
  const resolvedOkText = $derived(okText ?? componentText(i18n, effectiveLocale, 'common.confirm', config.localeMessages));
  const resolvedCancelText = $derived(cancelText ?? componentText(i18n, effectiveLocale, 'common.cancel', config.localeMessages));

  let pendingOk = $state(false);
  const isOkLoading = $derived(confirmLoading || pendingOk);
  const effectiveOpen = $derived(visible !== undefined ? visible : open);
  const effectiveSide = $derived(placement ?? side);
  const effectiveDestroyOnClose = $derived(destroyOnClose ?? unmountOnExit);
  const maskCfg = $derived(
    resolveOverlayMaskConfig(
      mask ??
        (typeof config.componentDefaults?.Drawer?.mask === 'boolean'
          ? config.componentDefaults.Drawer.mask
          : undefined),
      maskClosable,
    ),
  );
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Drawer',
      props: { open: effectiveOpen, side: effectiveSide, loading, resizable },
      ...(maskCfg.blur ? { baseClasses: { overlay: 'backdrop-blur-xs' } } : {}),
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );

  let prevOpen = $state<boolean | undefined>(undefined);
  $effect(() => {
    const current = effectiveOpen;
    if (prevOpen !== undefined && prevOpen !== current) {
      queueMicrotask(() => {
        afterOpenChange?.(current);
      });
    }
    prevOpen = current;
  });

  function setDrawerOpen(next: boolean): void {
    open = next;
    onOpenChange?.(next);
    onVisibleChange?.(next);
  }

  function handleSheetClose(): void {
    if (isOkLoading) return;
    onCancel?.();
    oncancel?.();
    onClose?.();
    setDrawerOpen(false);
  }

  async function handleOk(event: MouseEvent): Promise<void> {
    if (isOkLoading) return;
    const handler = onOk ?? onok;
    if (!handler) {
      setDrawerOpen(false);
      return;
    }
    try {
      const res: unknown = handler(event);
      if (res !== null && typeof res === 'object' && 'then' in res && typeof (res as PromiseLike<unknown>).then === 'function') {
        pendingOk = true;
        await (res as PromiseLike<unknown>);
      }
      pendingOk = false;
      setDrawerOpen(false);
    } catch {
      pendingOk = false;
    }
  }

  function attachInvokerTarget(node: HTMLElement): { destroy: () => void } {
    const onInvoker = (ev: Event): void => {
      const cmd =
        (ev as CustomEvent<{ command?: string }>).detail?.command ??
        (ev as Event & { command?: string }).command;
      if (cmd === 'show-modal' || cmd === 'show-popover') {
        setDrawerOpen(true);
      } else if (cmd === 'close' || cmd === 'request-close' || cmd === 'hide-popover') {
        handleSheetClose();
      } else if (cmd === 'toggle-popover') {
        if (effectiveOpen) handleSheetClose();
        else setDrawerOpen(true);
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
  <span {id} hidden aria-hidden="true" data-svadmin-invoker-target="Drawer" use:attachInvokerTarget></span>
{/if}

<Sheet.Root
  bind:open={() => effectiveOpen, (next) => { if (!next) handleSheetClose(); else setDrawerOpen(true); }}
  side={effectiveSide}
  {width}
  {height}
  mask={maskCfg.visible}
  {closable}
  escToClose={isOkLoading ? false : escToClose}
  maskClosable={isOkLoading ? false : maskCfg.maskClosable}
  closedBy={isOkLoading ? 'none' : closedBy}
  destroyOnClose={effectiveDestroyOnClose}
  {loading}
  {resizable}
  {push}
  {zIndex}
  {getContainer}
  onClose={handleSheetClose}
  {classNames}
  styles={slotStyles}
  data-svadmin-component="Drawer"
  class={cn('svadmin-drawer', className)}
>
  <Sheet.Content class={cn("svadmin-drawer__content flex h-full flex-col", anatomy.classes.content)} style={anatomy.styles.content}>
    {#if title !== undefined || extra}
      <Sheet.Header class={cn("flex flex-row items-center justify-between gap-2 pe-8", anatomy.classes.header)} style={anatomy.styles.header}>
        {#if title !== undefined}
          <Sheet.Title>
            {#if typeof title === 'string'}
              {title}
            {:else}
              {@render title()}
            {/if}
          </Sheet.Title>
        {:else}
          <span></span>
        {/if}
        {#if extra}
          <div class="svadmin-drawer__extra flex items-center gap-2">
            {@render extra()}
          </div>
        {/if}
      </Sheet.Header>
    {/if}

    <div class="svadmin-drawer__body flex-1 overflow-y-auto px-4 py-3">
      {@render children?.()}
    </div>

    {#if footer !== null && footer !== false}
      <Sheet.Footer class={cn("flex items-center justify-end gap-2 border-t border-border px-4 py-3", anatomy.classes.footer)} style={anatomy.styles.footer}>
        {#if footer}
          {@render footer()}
        {:else}
          <Button
            type="button"
            variant="secondary"
            size="default"
            disabled={isOkLoading}
            onclick={handleSheetClose}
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
      </Sheet.Footer>
    {/if}
  </Sheet.Content>
</Sheet.Root>
