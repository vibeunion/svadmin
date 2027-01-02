/**
 * 跨目标 `gpuix-svelte` 运行时桥接层与启动器工具。
 *
 * 将 `gpuix-svelte` 作为可选 peerDependency 动态解析：
 * - 在 Bun / Node 自定义渲染器环境下，直接调用原生 GPUI 接口（`set_css_vars` / `render_hot`）；
 * - 在浏览器预览或无头测试环境下，平滑回退到 DOM / noop 适配器，
 *   避免强绑定 `@gpuix/native` 导致 Web 构建与 Linux CI 类型检查受阻。
 */

export interface GpuiWindowKeyEvent {
  readonly key?: string | null | undefined;
  readonly editing?: boolean | undefined;
  readonly modifiers?: {
    readonly cmd?: boolean | undefined;
    readonly control?: boolean | undefined;
    readonly shift?: boolean | undefined;
    readonly alt?: boolean | undefined;
  } | undefined;
  preventDefault(): void;
}

export interface GpuiRenderOptions {
  readonly title?: string | undefined;
  readonly width?: number | undefined;
  readonly height?: number | undefined;
  readonly props?: Readonly<Record<string, unknown>> | undefined;
}

export interface GpuixRuntimeAdapter {
  readonly isGpuix: boolean;
  setCssVars(vars: Record<string, string | number | null>): void;
  setWindowTitle(title: string): void;
  onWindowKey(type: 'keydown' | 'keyup', handler: (event: GpuiWindowKeyEvent) => void): () => void;
  render(component: unknown, options?: GpuiRenderOptions): Record<string, unknown>;
  renderHot(entry: string | URL, options?: GpuiRenderOptions): Promise<void>;
}

export interface GpuiLaunchOptions {
  readonly entry: string;
  readonly runtime?: 'bun' | 'node' | undefined;
  readonly mode?: 'development' | 'production' | undefined;
  readonly extraArgs?: readonly string[] | undefined;
}

export interface GpuiLaunchCommand {
  readonly command: 'bun' | 'node';
  readonly args: readonly string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * 统一读取受控输入框文本：优先读取 GPUI 原生 `event.value`，其次回退到 DOM `event.target.value`。
 * 这样可以避免使用自定义渲染器不支持的 `bind:value`。
 */
export function readGpuiInputValue(event: unknown): string {
  if (!isRecord(event)) return '';
  if (typeof event['value'] === 'string') {
    return event['value'];
  }
  const target = event['target'];
  if (isRecord(target) && typeof target['value'] === 'string') {
    return target['value'];
  }
  return '';
}

function isEditableDomElement(target: EventTarget | null): boolean {
  if (!isRecord(target)) return false;
  const tagName = typeof target['tagName'] === 'string' ? target['tagName'].toUpperCase() : '';
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || target['isContentEditable'] === true;
}

/**
 * 创建 DOM / 无头环境的默认回退适配器。
 */
export function createFallbackGpuixRuntime(): GpuixRuntimeAdapter {
  return {
    isGpuix: false,
    setCssVars(vars: Record<string, string | number | null>): void {
      const rootStyle = globalThis.document?.documentElement?.style;
      if (!rootStyle) return;
      for (const [key, value] of Object.entries(vars)) {
        const propName = key.startsWith('--') ? key : `--${key}`;
        if (value === null) {
          rootStyle.removeProperty(propName);
        } else {
          rootStyle.setProperty(propName, String(value));
        }
      }
    },
    setWindowTitle(title: string): void {
      if (globalThis.document) {
        globalThis.document.title = title;
      }
    },
    onWindowKey(
      type: 'keydown' | 'keyup',
      handler: (event: GpuiWindowKeyEvent) => void,
    ): () => void {
      const win = globalThis.window;
      if (!win || typeof win.addEventListener !== 'function') {
        return () => undefined;
      }
      const listener = (rawEvent: Event): void => {
        if (!isRecord(rawEvent) || typeof rawEvent['key'] !== 'string') return;
        handler({
          key: rawEvent['key'],
          editing: isEditableDomElement(rawEvent.target),
          modifiers: {
            cmd: rawEvent['metaKey'] === true,
            control: rawEvent['ctrlKey'] === true,
            shift: rawEvent['shiftKey'] === true,
            alt: rawEvent['altKey'] === true,
          },
          preventDefault: () => rawEvent.preventDefault(),
        });
      };
      win.addEventListener(type, listener);
      return () => win.removeEventListener(type, listener);
    },
    render(): Record<string, unknown> {
      throw new Error(
        'Direct GPUI render requires the optional "gpuix-svelte" peer dependency running with custom-renderer conditions.',
      );
    },
    async renderHot(): Promise<void> {
      throw new Error(
        'Hot GPUI reload requires the optional "gpuix-svelte" peer dependency running with Bun or Node.',
      );
    },
  };
}

function adaptGpuixModule(mod: unknown): GpuixRuntimeAdapter | null {
  if (!isRecord(mod)) return null;
  const setCssVars = mod['set_css_vars'];
  const setWindowTitle = mod['set_window_title'];
  const onWindowKey = mod['on_window_key'];
  const render = mod['render'];
  const renderHot = mod['render_hot'];
  if (
    typeof setCssVars !== 'function' ||
    typeof setWindowTitle !== 'function' ||
    typeof onWindowKey !== 'function' ||
    typeof render !== 'function'
  ) {
    return null;
  }
  const isGpuix = mod['IS_GPUIX'] === true;

  return {
    isGpuix,
    setCssVars(vars: Record<string, string | number | null>): void {
      (setCssVars as (input: Record<string, string | number | null>) => void)(vars);
    },
    setWindowTitle(title: string): void {
      (setWindowTitle as (input: string) => void)(title);
    },
    onWindowKey(
      type: 'keydown' | 'keyup',
      handler: (event: GpuiWindowKeyEvent) => void,
    ): () => void {
      const dispose = (
        onWindowKey as (
          eventType: 'keydown' | 'keyup',
          cb: (event: GpuiWindowKeyEvent) => void,
        ) => unknown
      )(type, handler);
      return typeof dispose === 'function' ? (dispose as () => void) : () => undefined;
    },
    render(component: unknown, options?: GpuiRenderOptions): Record<string, unknown> {
      const result = (
        render as (comp: unknown, opts?: GpuiRenderOptions) => unknown
      )(component, options);
      return isRecord(result) ? result : {};
    },
    async renderHot(entry: string | URL, options?: GpuiRenderOptions): Promise<void> {
      if (typeof renderHot !== 'function') {
        throw new Error('Loaded gpuix-svelte entry does not export render_hot()');
      }
      await (renderHot as (target: string | URL, opts?: GpuiRenderOptions) => Promise<void>)(
        entry,
        options,
      );
    },
  };
}

/**
 * 解析当前环境可用的 `gpuix-svelte` 运行时适配器；未安装或解析失败时回退到 DOM/无头实现。
 */
export async function resolveGpuixRuntime(
  injected?: GpuixRuntimeAdapter | null,
): Promise<GpuixRuntimeAdapter> {
  if (injected) return injected;
  try {
    const moduleName = 'gpuix-svelte';
    const loaded: unknown = await import(/* @vite-ignore */ moduleName);
    return adaptGpuixModule(loaded) ?? createFallbackGpuixRuntime();
  } catch {
    return createFallbackGpuixRuntime();
  }
}

/**
 * 挂载 GPUI 桌面应用（需运行在启用 `gpuix-svelte` custom-renderer 条件的宿主进程中）。
 */
export async function mountGpuiAdminApp(
  component: unknown,
  options?: GpuiRenderOptions,
  injected?: GpuixRuntimeAdapter | null,
): Promise<Record<string, unknown>> {
  const runtime = await resolveGpuixRuntime(injected);
  return runtime.render(component, options);
}

/**
 * 以进程内热重载模式启动 GPUI 桌面应用入口文件。
 */
export async function renderHotGpuiAdminApp(
  entry: string | URL,
  options?: GpuiRenderOptions,
  injected?: GpuixRuntimeAdapter | null,
): Promise<void> {
  const runtime = await resolveGpuixRuntime(injected);
  await runtime.renderHot(entry, options);
}

/**
 * 生成启动 `gpuix-svelte` 原生渲染器所需的 Bun / Node CLI 参数列表。
 */
export function buildGpuiLaunchArgs(options: GpuiLaunchOptions): GpuiLaunchCommand {
  const runtime = options.runtime ?? 'bun';
  const mode = options.mode ?? 'development';
  const baseFlags = [
    '--conditions',
    'svelte-custom-renderer',
    '--conditions',
    'custom-renderer',
    ...(mode === 'development' ? ['--conditions', 'development'] : []),
  ];
  const loaderFlags = runtime === 'bun'
    ? ['--preload', 'gpuix-svelte/plugin']
    : ['--import', 'gpuix-svelte/register'];
  return {
    command: runtime,
    args: [...baseFlags, ...loaderFlags, options.entry, ...(options.extraArgs ?? [])],
  };
}
