import { getContext, setContext } from 'svelte';
import { toast } from '@svadmin/core';
import { notification, type NotificationController } from '../notifications.svelte.js';
import { modalConfirm, type ModalConfirmFacade } from './modal-confirm.svelte.js';

export interface AppContextValue {
  message: typeof toast;
  notification: NotificationController;
  modal: ModalConfirmFacade;
}

const APP_CONTEXT_KEY = Symbol('svadmin-app-context');

const defaultAppContext: AppContextValue = {
  message: toast,
  notification,
  modal: modalConfirm,
};

export function provideAppContext(value: AppContextValue = defaultAppContext): AppContextValue {
  setContext(APP_CONTEXT_KEY, value);
  return value;
}

export function useApp(): AppContextValue {
  return getContext<AppContextValue | undefined>(APP_CONTEXT_KEY) ?? defaultAppContext;
}
