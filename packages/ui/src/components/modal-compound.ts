import type { Component, ComponentProps } from 'svelte';
import ModalComponent from './Modal.svelte';
import * as DialogPrimitives from './ui/dialog/index.js';
import { modalConfirm, useModal, createModalController } from './modal-confirm.svelte.js';

type ModalBaseComponent = Component<ComponentProps<typeof ModalComponent>>;

export const Modal: ModalBaseComponent & typeof DialogPrimitives & {
  confirm: typeof modalConfirm.confirm;
  info: typeof modalConfirm.info;
  success: typeof modalConfirm.success;
  warning: typeof modalConfirm.warning;
  error: typeof modalConfirm.error;
  destroyAll: typeof modalConfirm.destroyAll;
  useModal: typeof useModal;
  createModalController: typeof createModalController;
} = Object.assign(ModalComponent as ModalBaseComponent, DialogPrimitives, {
  confirm: modalConfirm.confirm,
  info: modalConfirm.info,
  success: modalConfirm.success,
  warning: modalConfirm.warning,
  error: modalConfirm.error,
  destroyAll: modalConfirm.destroyAll,
  useModal,
  createModalController,
});
