/**
 * Shared Tooltip Singleton Controller (`@svadmin/ui` — Horizon-11 `h11-9`).
 *
 * Coordinates adjacent tooltip triggers so moving between items pans/morphs a single floating
 * tooltip container smoothly with zero flicker and zero re-entry delay within `warmGraceMs`.
 */

export interface TooltipSingletonItemRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface TooltipSingletonEntry {
  readonly id: string;
  readonly content: string;
  readonly placement?: 'top' | 'bottom' | 'left' | 'right';
  readonly rect: TooltipSingletonItemRect;
}

export interface TooltipSingletonControllerOptions {
  readonly openDelayMs?: number;
  readonly closeDelayMs?: number;
  readonly warmGraceMs?: number;
  readonly offsetPx?: number;
}

export function computeSingletonTooltipCoordinates(
  rect: TooltipSingletonItemRect,
  placement: 'top' | 'bottom' | 'left' | 'right' = 'top',
  offsetPx = 8,
): { readonly x: number; readonly y: number; readonly anchorTransform: string } {
  switch (placement) {
    case 'bottom':
      return {
        x: Math.round(rect.left + rect.width / 2),
        y: Math.round(rect.top + rect.height + offsetPx),
        anchorTransform: 'translate(-50%, 0)',
      };
    case 'left':
      return {
        x: Math.round(rect.left - offsetPx),
        y: Math.round(rect.top + rect.height / 2),
        anchorTransform: 'translate(-100%, -50%)',
      };
    case 'right':
      return {
        x: Math.round(rect.left + rect.width + offsetPx),
        y: Math.round(rect.top + rect.height / 2),
        anchorTransform: 'translate(0, -50%)',
      };
    case 'top':
    default:
      return {
        x: Math.round(rect.left + rect.width / 2),
        y: Math.round(rect.top - offsetPx),
        anchorTransform: 'translate(-50%, -100%)',
      };
  }
}

export function createTooltipSingletonController(options?: TooltipSingletonControllerOptions) {
  const openDelayMs = options?.openDelayMs ?? 220;
  const closeDelayMs = options?.closeDelayMs ?? 100;
  const warmGraceMs = options?.warmGraceMs ?? 320;
  const offsetPx = options?.offsetPx ?? 8;

  let active = $state<TooltipSingletonEntry | null>(null);
  let isOpen = $state(false);
  let isPanning = $state(false);
  let lastClosedAt = 0;
  let openTimer: ReturnType<typeof setTimeout> | null = null;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;

  function clearTimers(): void {
    if (openTimer !== null) {
      clearTimeout(openTimer);
      openTimer = null;
    }
    if (closeTimer !== null) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  function activate(entry: TooltipSingletonEntry, now = Date.now()): void {
    clearTimers();
    const warm = isOpen || (lastClosedAt > 0 && now - lastClosedAt <= warmGraceMs);
    if (warm || openDelayMs <= 0) {
      isPanning = isOpen && active !== null && active.id !== entry.id;
      active = entry;
      isOpen = true;
      return;
    }
    openTimer = setTimeout(() => {
      openTimer = null;
      isPanning = false;
      active = entry;
      isOpen = true;
    }, openDelayMs);
  }

  function deactivate(id?: string, now = Date.now()): void {
    if (id !== undefined && active && active.id !== id) return;
    clearTimers();
    if (closeDelayMs <= 0) {
      isOpen = false;
      isPanning = false;
      lastClosedAt = now;
      return;
    }
    closeTimer = setTimeout(() => {
      closeTimer = null;
      isOpen = false;
      isPanning = false;
      lastClosedAt = Date.now();
    }, closeDelayMs);
  }

  function dismissImmediate(now = Date.now()): void {
    clearTimers();
    isOpen = false;
    isPanning = false;
    lastClosedAt = now;
  }

  const coords = $derived(
    active
      ? computeSingletonTooltipCoordinates(active.rect, active.placement ?? 'top', offsetPx)
      : { x: 0, y: 0, anchorTransform: 'translate(-50%, -100%)' },
  );

  return {
    get active() { return active; },
    get open() { return isOpen; },
    get panning() { return isPanning; },
    get coords() { return coords; },
    activate,
    deactivate,
    dismissImmediate,
    dispose: clearTimers,
  };
}
