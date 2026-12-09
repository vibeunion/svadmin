<script lang="ts">
  import type { Snippet } from 'svelte';
  import { toast, type ToastGlobalConfig } from '@svadmin/core';
  import { cn } from '../utils.js';
  import {
    createNotificationController,
    provideNotificationController,
    bindNotificationRoot,
    type NotificationGlobalConfig,
  } from '../notifications.svelte.js';
  import {
    createModalController,
    provideModalController,
    bindModalRoot,
  } from './modal-confirm.svelte.js';
  import { provideAppContext } from './app-context.svelte.js';
  import ModalConfirmHost from './ModalConfirmHost.svelte';
  import Toast from './Toast.svelte';
  import NotificationHost from './NotificationHost.svelte';

  let {
    class: className = '',
    mountToast = true,
    mountNotification = true,
    messageConfig,
    notificationConfig,
    children,
  }: {
    class?: string;
    mountToast?: boolean;
    mountNotification?: boolean;
    messageConfig?: ToastGlobalConfig;
    notificationConfig?: NotificationGlobalConfig;
    children?: Snippet;
  } = $props();

  const notificationController = provideNotificationController(createNotificationController());
  const modalController = provideModalController(createModalController());

  $effect(() => {
    if (notificationConfig) notificationController.config(notificationConfig);
  });
  $effect(() => {
    if (messageConfig) toast.config(messageConfig);
  });

  const scopedMessage: typeof toast = {
    ...toast,
    useMessage: () => scopedMessage,
  };

  provideAppContext({
    message: scopedMessage,
    notification: notificationController,
    modal: modalController,
  });
</script>

<div
  class={cn('svadmin-app-root', className)}
  data-svadmin-component="App"
  use:bindNotificationRoot={notificationController}
  use:bindModalRoot={modalController}
>
  {@render children?.()}
  <ModalConfirmHost controller={modalController} />
  {#if mountToast}
    <Toast />
  {/if}
  {#if mountNotification}
    <NotificationHost />
  {/if}
</div>
