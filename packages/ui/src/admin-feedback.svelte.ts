import { toast } from '@svadmin/core';
import {
  hasComponentConfig,
  useComponentConfig,
  type ComponentConfig,
} from './components/component-config.js';
import {
  useConfirmDialogController,
  type ConfirmDialogChoiceOptions,
  type ConfirmDialogFacade,
  type ConfirmDialogOptions,
  type ConfirmDialogScopeConfig,
  type PromptDialogOptions,
} from './confirm-dialog.svelte.js';
import { useNotificationController, type NotificationController } from './notifications.svelte.js';

export interface AdminFeedbackScopeSnapshot {
  readonly hasProvider: boolean;
  readonly theme: 'light' | 'dark' | 'system';
  readonly resolvedScheme: 'light' | 'dark' | undefined;
  readonly colorPreset: string;
  readonly density: 'default' | 'compact' | 'comfortable';
  readonly direction: 'ltr' | 'rtl';
  readonly locale: string;
  readonly zIndex: number;
  readonly scopedContainer: boolean;
  readonly effectGlobalNotice: boolean;
}

export interface AdminFeedback {
  readonly message: typeof toast;
  readonly notification: NotificationController;
  readonly confirm: ConfirmDialogFacade;
  readonly prompt: (options: PromptDialogOptions) => Promise<string | null>;
  readonly config: ComponentConfig;
  /** 当前调用点捕获的 ConfigProvider 子树作用域实时快照（主题/色系/密度/方向/语种）。 */
  readonly scope: AdminFeedbackScopeSnapshot;
}

/**
 * 在组件上下文中统一获取消息提示（toast）、通知（notification）、确认框（confirm）与局部子树配置（config / scope）。
 * 在嵌套 ConfigProvider 子树中调用时，命令式 confirm / prompt 会自动携带该子树的主题、语种与方向快照；
 * 未显式挂载 Provider 时安全回退到全局单例，适配轻量页面与测试夹具。
 */
export function useAdminFeedback(): AdminFeedback {
  const controller = useConfirmDialogController();
  const providerPresent = hasComponentConfig();
  const liveConfig = useComponentConfig();

  const scope: AdminFeedbackScopeSnapshot = {
    get hasProvider() {
      return providerPresent;
    },
    get theme() {
      return liveConfig.theme;
    },
    get resolvedScheme() {
      return liveConfig.resolvedScheme;
    },
    get colorPreset() {
      return liveConfig.colorPreset;
    },
    get density() {
      return liveConfig.density;
    },
    get direction() {
      return liveConfig.direction;
    },
    get locale() {
      return liveConfig.locale;
    },
    get zIndex() {
      return liveConfig.zIndex;
    },
    get scopedContainer() {
      return liveConfig.scopedContainer;
    },
    get effectGlobalNotice() {
      return liveConfig.effectGlobalNotice;
    },
  };

  function currentScopeConfig(): ConfirmDialogScopeConfig | undefined {
    if (!providerPresent) return undefined;
    return {
      theme: liveConfig.theme,
      resolvedScheme: liveConfig.resolvedScheme,
      colorPreset: liveConfig.colorPreset,
      density: liveConfig.density,
      direction: liveConfig.direction,
      locale: liveConfig.locale,
      zIndex: liveConfig.zIndex,
      localeMessages: liveConfig.localeMessages,
    };
  }

  function injectScope<T extends { scopeConfig?: ConfirmDialogScopeConfig | undefined }>(
    options: T,
  ): T {
    if (options.scopeConfig !== undefined || !providerPresent) return options;
    return { ...options, scopeConfig: currentScopeConfig() };
  }

  const confirm: ConfirmDialogFacade = Object.assign(
    (options: ConfirmDialogOptions): Promise<boolean> => controller.confirm(injectScope(options)),
    {
      choice: (options: ConfirmDialogChoiceOptions) => controller.choice(injectScope(options)),
      prompt: (options: PromptDialogOptions) => controller.prompt(injectScope(options)),
      warning: (options: Omit<ConfirmDialogOptions, 'variant'>) =>
        controller.warning(injectScope(options)),
      danger: (options: Omit<ConfirmDialogOptions, 'variant'>) =>
        controller.danger(injectScope(options)),
      info: (options: Omit<ConfirmDialogOptions, 'variant'>) =>
        controller.info(injectScope(options)),
      clear: () => controller.clear(),
    },
  );
  const { variant: resolvedVariant, ...resolvedConfig } = liveConfig;
  const config: ComponentConfig =
    resolvedVariant === undefined
      ? resolvedConfig
      : { ...resolvedConfig, variant: resolvedVariant };
  return {
    message: toast,
    notification: useNotificationController(),
    confirm,
    prompt: (options: PromptDialogOptions) => controller.prompt(injectScope(options)),
    config,
    scope,
  };
}

export const useAppFeedback = useAdminFeedback;
