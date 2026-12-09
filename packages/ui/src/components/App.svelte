<script lang="ts">
  import type { Snippet } from 'svelte';
  import { toast } from '@svadmin/core';
  import { cn } from '../utils.js';
  import {
    createNotificationController,
    provideNotificationController,
    bindNotificationRoot,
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
    children,
  }: {
    class?: string;
    mountToast?: boolean;
    mountNotification?: boolean;
    children?: Snippet;
  } = $props();

  const notificationController = provideNotificationController(createNotificationController());
  const modalController = provideModalController(createModalController());

  provideAppContext({
    message: toast,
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
