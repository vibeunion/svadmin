/**
 * Context-Inheriting Imperative Modal Hook (`useModal()` — `@svadmin/ui` Horizon-11 `h11-9`)
 * and Viewport-Clamped Drag Offset Utility.
 */

export type OverlayMaskProp =
  | boolean
  | {
      readonly blur?: boolean | undefined;
      readonly closable?: boolean | undefined;
    };

export function resolveOverlayMaskConfig(
  mask: OverlayMaskProp | undefined,
  maskClosableProp: boolean | undefined,
): {
  readonly visible: boolean;
  readonly blur: boolean;
  readonly maskClosable: boolean | undefined;
} {
  if (mask === false) {
    return { visible: false, blur: false, maskClosable: maskClosableProp ?? false };
  }
  if (typeof mask === 'object' && mask !== null) {
    return {
      visible: true,
      blur: Boolean(mask.blur),
      maskClosable: mask.closable ?? maskClosableProp,
    };
  }
  return {
    visible: true,
    blur: false,
    maskClosable: maskClosableProp,
  };
}

export function clampModalDragOffsetToViewport(options: {
  readonly deltaX: number;
  readonly deltaY: number;
  readonly initialRect: { readonly left: number; readonly top: number; readonly width: number; readonly height: number };
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly minMarginPx?: number;
}): { readonly x: number; readonly y: number } {
  const margin = options.minMarginPx ?? 12;
  const minX = margin - options.initialRect.left;
  const maxX = Math.max(minX, options.viewportWidth - margin - (options.initialRect.left + options.initialRect.width));
  const minY = margin - options.initialRect.top;
  const maxY = Math.max(minY, options.viewportHeight - margin - (options.initialRect.top + options.initialRect.height));
  return {
    x: Math.min(maxX, Math.max(minX, options.deltaX)),
    y: Math.min(maxY, Math.max(minY, options.deltaY)),
  };
}

export interface ImperativeModalOptions {
  readonly id?: string;
  readonly title: string;
  readonly content?: string;
  readonly tone?: 'confirm' | 'info' | 'warning' | 'danger';
  readonly okText?: string;
  readonly cancelText?: string;
  readonly showCancel?: boolean;
  readonly mask?: OverlayMaskProp;
  readonly draggable?: boolean;
  readonly onOk?: () => unknown;
  readonly onCancel?: () => void;
}

export interface ActiveImperativeModalItem extends ImperativeModalOptions {
  readonly key: string;
  readonly resolve: (confirmed: boolean) => void;
}

export interface ImperativeModalController {
  readonly items: readonly ActiveImperativeModalItem[];
  readonly confirm: (opts: ImperativeModalOptions) => Promise<boolean>;
  readonly info: (opts: Omit<ImperativeModalOptions, 'tone' | 'showCancel'>) => Promise<boolean>;
  readonly warning: (opts: Omit<ImperativeModalOptions, 'tone'>) => Promise<boolean>;
  readonly error: (opts: Omit<ImperativeModalOptions, 'tone'>) => Promise<boolean>;
  readonly settle: (key: string, confirmed: boolean) => void;
  readonly destroyAll: () => void;
}

export function useModal(): ImperativeModalController {
  let queue = $state<ActiveImperativeModalItem[]>([]);
  let seq = 0;

  function openWithTone(opts: ImperativeModalOptions): Promise<boolean> {
    seq += 1;
    const key = opts.id ?? `svadmin_modal_${seq}`;
    return new Promise<boolean>((resolve) => {
      queue = [...queue, { ...opts, key, resolve }];
    });
  }

  function settle(key: string, confirmed: boolean): void {
    const target = queue.find((item) => item.key === key);
    if (!target) return;
    queue = queue.filter((item) => item.key !== key);
    if (!confirmed) target.onCancel?.();
    target.resolve(confirmed);
  }

  function destroyAll(): void {
    const pending = [...queue];
    queue = [];
    for (const item of pending) {
      item.resolve(false);
    }
  }

  return {
    get items() { return queue; },
    confirm: (opts) => openWithTone({ showCancel: true, tone: opts.tone ?? 'confirm', ...opts }),
    info: (opts) => openWithTone({ ...opts, tone: 'info', showCancel: false }),
    warning: (opts) => openWithTone({ showCancel: true, ...opts, tone: 'warning' }),
    error: (opts) => openWithTone({ showCancel: true, ...opts, tone: 'danger' }),
    settle,
    destroyAll,
  };
}
