import { toast } from '@svadmin/core';
import { useComponentConfig, type ComponentConfig } from './components/component-config.js';
import {
  useConfirmDialogController,
  type ConfirmDialogChoiceOptions,
  type ConfirmDialogFacade,
  type ConfirmDialogOptions,
  type PromptDialogOptions,
} from './confirm-dialog.svelte.js';
import { useNotificationController, type NotificationController } from './notifications.svelte.js';

export interface AdminFeedback {
  readonly message: typeof toast;
  readonly notification: NotificationController;
  readonly confirm: ConfirmDialogFacade;
  readonly prompt: (options: PromptDialogOptions) => Promise<string | null>;
  readonly config: ComponentConfig;
}

/**
 * 在组件上下文中统一获取消息提示（toast）、通知（notification）、确认框（confirm）与全局配置（config）。
 * 在未显式挂载 Provider 时安全回退到全局单例，适配轻量页面与测试夹具。
 */
export function useAdminFeedback(): AdminFeedback {
  const controller = useConfirmDialogController();
  const confirm: ConfirmDialogFacade = Object.assign(
    (options: ConfirmDialogOptions): Promise<boolean> => controller.confirm(options),
    {
      choice: (options: ConfirmDialogChoiceOptions) => controller.choice(options),
      prompt: (options: PromptDialogOptions) => controller.prompt(options),
      warning: (options: Omit<ConfirmDialogOptions, 'variant'>) => controller.warning(options),
      danger: (options: Omit<ConfirmDialogOptions, 'variant'>) => controller.danger(options),
      info: (options: Omit<ConfirmDialogOptions, 'variant'>) => controller.info(options),
      clear: () => controller.clear(),
    },
  );
  const { variant: resolvedVariant, ...resolvedConfig } = useComponentConfig();
  const config: ComponentConfig = resolvedVariant === undefined
    ? resolvedConfig
    : { ...resolvedConfig, variant: resolvedVariant };
  return {
    message: toast,
    notification: useNotificationController(),
    confirm,
    prompt: (options: PromptDialogOptions) => controller.prompt(options),
    config,
  };
}

export const useAppFeedback = useAdminFeedback;
