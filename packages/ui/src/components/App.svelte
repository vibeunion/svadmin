<script lang="ts">
  import type { Snippet } from 'svelte';
  import { toast } from '@svadmin/core';
  import { cn } from '../utils.js';
  import { notification } from '../notifications.svelte.js';
  import { modalConfirm } from './modal-confirm.svelte.js';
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

  provideAppContext({
    message: toast,
    notification,
    modal: modalConfirm,
  });
</script>

<div class={cn('svadmin-app-root', className)} data-svadmin-component="App">
  {@render children?.()}
  <ModalConfirmHost />
  {#if mountToast}
    <Toast />
  {/if}
  {#if mountNotification}
    <NotificationHost />
  {/if}
</div>
