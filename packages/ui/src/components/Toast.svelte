<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import { onMount } from 'svelte';
  import { Toaster, toast as sonner, type ToasterProps } from 'svelte-sonner';
  import {
    consumePromiseQueue,
    consumeToastDismissQueue,
    consumeToastQueue,
    getPromiseQueue,
    getResolvedTheme,
    getToastConfig,
    getToastDismissQueue,
    getToastQueue,
    getToasts,
    removeToast,
  } from '@svadmin/core';
  import { registerToastHost, type ToastHostRegistration } from './toast-host.svelte.js';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { isRtlDirection, useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';

  // 仅在出现可撤销删除提示时按需加载 UndoableNotification 及 Progress 组件。
  let undoableNotificationModulePromise: Promise<typeof import('./UndoableNotification.svelte')> | null = null;
  function getUndoableNotificationModule(): Promise<typeof import('./UndoableNotification.svelte')> {
    undoableNotificationModulePromise ??= import('./UndoableNotification.svelte');
    return undoableNotificationModulePromise;
  }

  let {
    placement: placementProp,
    classNames,
    styles,
  }: {
    placement?: 'top' | 'bottom';
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Toast'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Toast'>> | undefined;
  } = $props();
  const config = useComponentConfig();
  let host = $state<ToastHostRegistration | null>(null);
  let sheetOpen = $state(false);
  let domRtl = $state(false);
  const isActiveHost = $derived(host?.isActive() ?? false);
  const visibleUndoToasts = $derived(getToasts().slice(-3));
  const theme = $derived(getResolvedTheme() === 'dark' ? 'dark' : 'light');
  const globalToastCfg = $derived(getToastConfig());
  const placement = $derived(placementProp ?? globalToastCfg.placement);
  const isRtl = $derived(config.direction === 'rtl' || domRtl);
  const toastPosition = $derived<'top-right' | 'bottom-left' | 'bottom-right' | 'top-center' | 'bottom-center'>(
    placement === 'top' ? 'top-center' : placement === 'bottom' ? 'bottom-center' : sheetOpen ? (isRtl ? 'bottom-right' : 'bottom-left') : 'top-center',
  );
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Toast',
      props: { placement, position: toastPosition, theme },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  onMount(() => {
    const syncSheetState = (): void => {
      const sheetEl = document.querySelector('.svadmin-sheet-panel');
      sheetOpen = sheetEl !== null;
      domRtl = isRtlDirection(sheetEl ?? document.body, config.direction);
    };
    syncSheetState();
    const sheetObserver = new MutationObserver(syncSheetState);
    sheetObserver.observe(document.body, { childList: true, subtree: true });
    sheetObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
    const registration = registerToastHost();
    host = registration;

    return () => {
      sheetObserver.disconnect();
      registration.unregister();
    };
  });

  $effect(() => {
    if (!isActiveHost) return;
    const queue = getToastQueue();
    if (queue.length > 0) {
      for (const t of queue) {
        const options = definedOptions({
          duration: t.duration === 0 ? Number.POSITIVE_INFINITY : t.duration,
          id: t.key ?? t.id,
          closeButton: t.closable,
        });
        switch (t.type) {
          case 'success': sonner.success(t.message, options); break;
          case 'error': sonner.error(t.message, options); break;
          case 'warning': sonner.warning(t.message, options); break;
          case 'info': sonner.info(t.message, options); break;
          case 'loading': sonner.loading(t.message, options); break;
          case 'normal': sonner.message(t.message, options); break;
        }
      }
      consumeToastQueue();
    }
  });

  $effect(() => {
    if (!isActiveHost) return;
    const dQueue = getToastDismissQueue();
    if (dQueue.length > 0) {
      for (const item of dQueue) {
        sonner.dismiss(item.key === null ? undefined : item.key);
      }
      consumeToastDismissQueue();
    }
  });

  $effect(() => {
    if (!isActiveHost) return;
    const pQueue = getPromiseQueue();
    if (pQueue.length > 0) {
      for (const p of pQueue) {
        sonner.promise(p.promise, p.opts);
      }
      consumePromiseQueue();
    }
  });

  const toasterProps = $derived({
    dir: isRtl ? 'rtl' : 'ltr',
    position: toastPosition,
    richColors: false,
    closeButton: false,
    expand: false,
    visibleToasts: globalToastCfg.maxCount ?? 3,
    ...(globalToastCfg.top !== undefined ? { offset: globalToastCfg.top } : {}),
    theme,
    toastOptions: {
      classes: {
        toast: cn('svadmin-toast-item mx-auto min-h-10 w-fit min-w-40 max-w-[min(32rem,calc(100vw-2rem))] rounded-[var(--radius)] border border-border bg-popover px-4 py-[9px] font-sans text-[length:var(--svadmin-text-body)] leading-[var(--svadmin-leading-body)] text-foreground shadow-[var(--svadmin-shadow-popup)] [&_[data-icon]]:size-4 [&_[data-icon]]:shrink-0 data-[type=success]:[&_[data-icon]]:text-[var(--success)] data-[type=error]:[&_[data-icon]]:text-destructive data-[type=warning]:[&_[data-icon]]:text-[var(--warning)] data-[type=info]:[&_[data-icon]]:text-primary', slotMap.classes.root),
        title: slotMap.classes.title,
        description: slotMap.classes.description,
        actionButton: slotMap.classes.action,
        closeButton: slotMap.classes.close,
        icon: slotMap.classes.icon,
      },
    }
  } satisfies ToasterProps);

  function undo(id: number, callback?: () => void): void {
    removeToast(id);
    callback?.();
  }

  function commit(id: number, callback?: () => void): void {
    removeToast(id);
    callback?.();
  }
</script>

{#if isActiveHost}
  <Toaster {...toasterProps} />
  {#if visibleUndoToasts.length > 0}
    {#await getUndoableNotificationModule() then undoableModule}
      <div
        class="pointer-events-none fixed bottom-4 left-4 right-4 z-[100] flex flex-col-reverse gap-2 sm:bottom-6 sm:left-1/2 sm:right-auto sm:w-[min(32rem,calc(100vw-3rem))] sm:-translate-x-1/2"
        data-svadmin-undo-stack
      >
        {#each visibleUndoToasts as item (item.id)}
          <undoableModule.default
            message={item.message}
            {...definedOptions({ "duration": item.duration })}
            embedded
            managedExternally
            onUndo={() => undo(item.id, item.onUndo)}
            onTimeout={() => commit(item.id, item.onTimeout)}
          />
        {/each}
      </div>
    {/await}
  {/if}
{/if}
