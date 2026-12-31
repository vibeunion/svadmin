import { getContext, onDestroy, setContext, type Snippet } from 'svelte';

export type ConfirmDialogVariant = 'danger' | 'warning' | 'info';
export type ConfirmDialogChoice = 'confirm' | 'alternate' | 'cancel';

export interface ConfirmDialogScopeConfig {
  readonly theme?: 'light' | 'dark' | 'system' | undefined;
  readonly resolvedScheme?: 'light' | 'dark' | undefined;
  readonly colorPreset?: string | undefined;
  readonly density?: 'default' | 'compact' | 'comfortable' | undefined;
  readonly direction?: 'ltr' | 'rtl' | undefined;
  readonly locale?: string | undefined;
  readonly zIndex?: number | undefined;
  readonly localeMessages?: Readonly<Record<string, string>> | undefined;
}

export interface ConfirmDialogOptions {
  title?: string | undefined;
  message?: string | undefined;
  content?: string | Snippet | undefined;
  confirmText?: string | undefined;
  okText?: string | undefined;
  cancelText?: string | undefined;
  variant?: ConfirmDialogVariant | undefined;
  /** 调用点所在的局部 ConfigProvider 子树配置快照，使命令式弹窗继承局部主题/语种/方向。 */
  scopeConfig?: ConfirmDialogScopeConfig | undefined;
  /** 可选异步确认钩子；抛出或返回 rejected Promise 时保持弹窗打开并展示错误 */
  onConfirm?: (() => void | Promise<void>) | undefined;
}

export interface ConfirmDialogChoiceOptions extends ConfirmDialogOptions {
  /** 第三动作按钮文案（例如「放弃修改」「直接离开」），点击后返回 'alternate' */
  alternateText?: string | undefined;
  alternateVariant?: 'outline' | 'secondary' | 'destructive' | 'ghost' | undefined;
  onAlternate?: (() => void | Promise<void>) | undefined;
}

export interface PromptDialogOptions {
  title?: string | undefined;
  message?: string | undefined;
  content?: string | Snippet | undefined;
  label?: string | undefined;
  placeholder?: string | undefined;
  defaultValue?: string | undefined;
  /** 按业务调用点记住上次提交的原因/输入；SSR 或隐私存储受限时安全回退到 defaultValue */
  rememberKey?: string | undefined;
  multiline?: boolean | undefined;
  rows?: number | undefined;
  minLength?: number | undefined;
  minLengthMessage?: string | undefined;
  maxLength?: number | undefined;
  required?: boolean | undefined;
  requiredMessage?: string | undefined;
  confirmText?: string | undefined;
  okText?: string | undefined;
  cancelText?: string | undefined;
  variant?: ConfirmDialogVariant | undefined;
  scopeConfig?: ConfirmDialogScopeConfig | undefined;
  validate?: ((value: string) => string | null | undefined) | undefined;
  onConfirm?: ((value: string) => void | Promise<void>) | undefined;
}

export interface ConfirmDialogRequest extends ConfirmDialogChoiceOptions {
  readonly id: number;
  readonly kind?: 'confirm' | 'choice' | 'prompt';
  readonly prompt?: PromptDialogOptions | undefined;
  readonly resolve: (confirmed: boolean) => void;
  readonly resolveChoice?: ((choice: ConfirmDialogChoice) => void) | undefined;
  readonly resolvePrompt?: ((value: string | null) => void) | undefined;
}

export interface ConfirmDialogController {
  readonly current: ConfirmDialogRequest | null;
  readonly queue: readonly ConfirmDialogRequest[];
  confirm(options: ConfirmDialogOptions): Promise<boolean>;
  choice(options: ConfirmDialogChoiceOptions): Promise<ConfirmDialogChoice>;
  prompt(options: PromptDialogOptions): Promise<string | null>;
  danger(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  warning(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  info(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  resolveCurrent(promptValue?: string): void;
  alternateCurrent(): void;
  cancelCurrent(): void;
  clear(): void;
}

export function createConfirmDialogController(): ConfirmDialogController {
  let nextId = 0;
  let queue = $state<ConfirmDialogRequest[]>([]);

  function shiftAndSettle(choice: ConfirmDialogChoice, promptValue?: string): void {
    const [head, ...rest] = queue;
    if (!head) return;
    queue = rest;
    if (head.kind === 'prompt') {
      head.resolvePrompt?.(choice === 'confirm' ? (promptValue ?? '') : null);
      head.resolve(choice === 'confirm');
      return;
    }
    if (head.kind === 'choice') {
      head.resolveChoice?.(choice);
      head.resolve(choice === 'confirm');
      return;
    }
    head.resolve(choice === 'confirm');
  }

  function confirm(options: ConfirmDialogOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      const request: ConfirmDialogRequest = {
        ...options,
        id: nextId++,
        kind: 'confirm',
        resolve,
      };
      queue = [...queue, request];
    });
  }

  function choice(options: ConfirmDialogChoiceOptions): Promise<ConfirmDialogChoice> {
    return new Promise<ConfirmDialogChoice>((resolveChoice) => {
      const request: ConfirmDialogRequest = {
        ...options,
        id: nextId++,
        kind: 'choice',
        resolve: () => undefined,
        resolveChoice,
      };
      queue = [...queue, request];
    });
  }

  function prompt(options: PromptDialogOptions): Promise<string | null> {
    return new Promise<string | null>((resolvePrompt) => {
      const request: ConfirmDialogRequest = {
        title: options.title,
        message: options.message,
        content: options.content,
        confirmText: options.confirmText,
        okText: options.okText,
        cancelText: options.cancelText,
        variant: options.variant ?? 'info',
        scopeConfig: options.scopeConfig,
        id: nextId++,
        kind: 'prompt',
        prompt: options,
        resolve: () => undefined,
        resolvePrompt,
      };
      queue = [...queue, request];
    });
  }

  function clear(): void {
    const pending = queue;
    queue = [];
    for (const item of pending) {
      item.resolvePrompt?.(null);
      item.resolveChoice?.('cancel');
      item.resolve(false);
    }
  }

  function withVariant(variant: ConfirmDialogVariant) {
    return (options: Omit<ConfirmDialogOptions, 'variant'>) => confirm({ ...options, variant });
  }

  return {
    get current() {
      return queue[0] ?? null;
    },
    get queue() {
      return queue;
    },
    confirm,
    choice,
    prompt,
    danger: withVariant('danger'),
    warning: withVariant('warning'),
    info: withVariant('info'),
    resolveCurrent: (promptValue?: string) => shiftAndSettle('confirm', promptValue),
    alternateCurrent: () => shiftAndSettle('alternate'),
    cancelCurrent: () => shiftAndSettle('cancel'),
    clear,
  };
}

const sharedController = createConfirmDialogController();
const mountedControllers = new Set<ConfirmDialogController>();
const confirmDialogRoots = new WeakMap<Node, ConfirmDialogController>();

const CONFIRM_DIALOG_CONTEXT = Symbol('svadmin-confirm-dialog-controller');

function onlyMountedController(): ConfirmDialogController | undefined {
  if (mountedControllers.size !== 1) return undefined;
  for (const controller of mountedControllers) return controller;
  return undefined;
}

function controllerFromFocus(): ConfirmDialogController | undefined {
  if (typeof document === 'undefined') return undefined;
  let current: Node | null = document.activeElement;
  while (current) {
    const found = confirmDialogRoots.get(current);
    if (found) return found;
    current = current.parentNode;
  }
  return undefined;
}

function activeController(): ConfirmDialogController {
  return controllerFromFocus() ?? onlyMountedController() ?? sharedController;
}

/**
 * 在 AdminApp（或自定义宿主）初始化时调用，使确认弹窗队列归属于当前组件树。
 */
export function provideConfirmDialogController(
  controller: ConfirmDialogController = createConfirmDialogController(),
): ConfirmDialogController {
  setContext(CONFIRM_DIALOG_CONTEXT, controller);
  mountedControllers.add(controller);
  onDestroy(() => {
    mountedControllers.delete(controller);
    controller.clear();
  });
  return controller;
}

/** 绑定 DOM 根与确认弹窗队列，供命令式 `confirmDialog()` 定位宿主应用。 */
export function bindConfirmDialogRoot(node: HTMLElement, controller: ConfirmDialogController) {
  confirmDialogRoots.set(node, controller);
  return {
    destroy() {
      confirmDialogRoots.delete(node);
    },
  };
}

/** 组件初始化时捕获当前树的确认弹窗控制器。 */
export function useConfirmDialogController(): ConfirmDialogController {
  return getContext<ConfirmDialogController | undefined>(CONFIRM_DIALOG_CONTEXT) ?? activeController();
}

export interface ConfirmDialogFacade {
  (options: ConfirmDialogOptions): Promise<boolean>;
  choice(options: ConfirmDialogChoiceOptions): Promise<ConfirmDialogChoice>;
  prompt(options: PromptDialogOptions): Promise<string | null>;
  danger(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  warning(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  info(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  clear(): void;
}

/**
 * 命令式 Promise 确认对话框，挂载 `<ConfirmDialogHost />`（`AdminApp` 已内置）即可使用。
 */
export const confirmDialog: ConfirmDialogFacade = Object.assign(
  (options: ConfirmDialogOptions): Promise<boolean> => activeController().confirm(options),
  {
    choice: (options: ConfirmDialogChoiceOptions) => activeController().choice(options),
    prompt: (options: PromptDialogOptions) => activeController().prompt(options),
    danger: (options: Omit<ConfirmDialogOptions, 'variant'>) => activeController().danger(options),
    warning: (options: Omit<ConfirmDialogOptions, 'variant'>) => activeController().warning(options),
    info: (options: Omit<ConfirmDialogOptions, 'variant'>) => activeController().info(options),
    clear: () => activeController().clear(),
  },
);

/**
 * 命令式 Promise 输入对话框，复用 `<ConfirmDialogHost />` 宿主队列，支持单行输入与多行原因填写（⌘Enter / Ctrl+Enter 提交）。
 */
export function promptDialog(options: PromptDialogOptions): Promise<string | null> {
  return activeController().prompt(options);
}

export const PROMPT_DIALOG_STORAGE_PREFIX = 'svadmin:prompt-memory:';

export interface PromptMemoryStorageLike {
  getItem?(key: string): string | null;
  setItem?(key: string, value: string): void;
  removeItem?(key: string): void;
}

function defaultPromptStorage(): PromptMemoryStorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function promptMemoryStorageKey(rememberKey: string): string {
  return `${PROMPT_DIALOG_STORAGE_PREFIX}${rememberKey.trim()}`;
}

export function readRememberedPromptValue(
  rememberKey: string | undefined,
  fallback = '',
  storage: PromptMemoryStorageLike | null = defaultPromptStorage(),
): string {
  const key = rememberKey?.trim();
  if (!key || !storage?.getItem) return fallback;
  try {
    const saved = storage.getItem(promptMemoryStorageKey(key));
    return saved !== null && saved.length > 0 ? saved : fallback;
  } catch {
    return fallback;
  }
}

export function writeRememberedPromptValue(
  rememberKey: string | undefined,
  value: string,
  storage: PromptMemoryStorageLike | null = defaultPromptStorage(),
): void {
  const key = rememberKey?.trim();
  if (!key || !storage) return;
  const trimmed = value.trim();
  try {
    if (trimmed.length > 0) {
      storage.setItem?.(promptMemoryStorageKey(key), trimmed);
    } else {
      storage.removeItem?.(promptMemoryStorageKey(key));
    }
  } catch {
    // 隐私浏览或配额满时静默降级，不阻塞受控确认提交
  }
}
