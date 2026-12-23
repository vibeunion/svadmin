import { parseBigDecimal } from '@svadmin/core/big-decimal';
import { cn } from '../utils.js';
import type { resolveControlSize, ControlVariant } from './component-config.js';

export type NumericInputMode = 'number' | 'currency' | 'percent' | 'spinner';
export type NumericInputControlsMode = 'embed' | 'button' | 'spinner';

export const NUMERIC_AUTO_REPEAT_DELAY_MS = 420;
export const NUMERIC_AUTO_REPEAT_INTERVAL_MS = 75;

export function resolveNumericControlSizeClasses(resolvedSize: ReturnType<typeof resolveControlSize>): {
  readonly controlHeightClass: string;
  readonly buttonSquareClass: string;
} {
  if (resolvedSize === 'mini') {
    return { controlHeightClass: 'min-h-6 h-6 text-xs', buttonSquareClass: 'h-6 w-6' };
  }
  if (resolvedSize === 'compact') {
    return { controlHeightClass: 'min-h-7 h-7 text-xs', buttonSquareClass: 'h-7 w-7' };
  }
  if (resolvedSize === 'lg') {
    return { controlHeightClass: 'min-h-9 h-9 text-sm', buttonSquareClass: 'h-9 w-9' };
  }
  return { controlHeightClass: 'min-h-8 h-8 text-sm', buttonSquareClass: 'h-8 w-8' };
}

export function resolveNumericContainerSurfaceClass(options: {
  readonly disabled: boolean;
  readonly variant: ControlVariant | undefined;
  readonly isError: boolean;
  readonly isWarning: boolean;
}): string {
  const { disabled, variant, isError, isWarning } = options;
  if (disabled) {
    return 'border-transparent bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] cursor-not-allowed';
  }
  if (variant === 'outlined') {
    return cn(
      'bg-card focus-within:border-[var(--ring)]',
      isError
        ? 'border-destructive focus-within:border-destructive'
        : isWarning
          ? 'border-warning focus-within:border-warning'
          : 'border-input',
    );
  }
  if (variant === 'borderless') {
    return 'border-transparent bg-transparent';
  }
  if (variant === 'underlined') {
    return cn(
      'rounded-none border-0 border-b bg-transparent focus-within:border-b-[var(--ring)]',
      isError ? 'border-b-destructive' : isWarning ? 'border-b-warning' : 'border-b-input',
    );
  }
  if (isError) {
    return 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)] focus-within:border-destructive focus-within:bg-card';
  }
  if (isWarning) {
    return 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)] focus-within:border-warning focus-within:bg-card';
  }
  return 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)] focus-within:border-[var(--ring)] focus-within:bg-card';
}

export interface NumericAutoRepeatController {
  readonly start: (direction: 1 | -1, event: PointerEvent) => void;
  readonly stop: () => void;
  readonly handleClick: (direction: 1 | -1) => void;
}

export function createNumericAutoRepeatController(options: {
  readonly isBlocked: () => boolean;
  readonly onStep: (direction: 1 | -1) => void;
  readonly delayMs?: number;
  readonly intervalMs?: number;
}): NumericAutoRepeatController {
  const delayMs = options.delayMs ?? NUMERIC_AUTO_REPEAT_DELAY_MS;
  const intervalMs = options.intervalMs ?? NUMERIC_AUTO_REPEAT_INTERVAL_MS;
  let holdDelayTimer: ReturnType<typeof setTimeout> | undefined;
  let holdIntervalTimer: ReturnType<typeof setInterval> | undefined;
  let didHoldRepeat = false;

  function stop(): void {
    if (holdDelayTimer !== undefined) {
      clearTimeout(holdDelayTimer);
      holdDelayTimer = undefined;
    }
    if (holdIntervalTimer !== undefined) {
      clearInterval(holdIntervalTimer);
      holdIntervalTimer = undefined;
    }
  }

  function start(direction: 1 | -1, event: PointerEvent): void {
    if (options.isBlocked() || event.button !== 0) return;
    stop();
    didHoldRepeat = false;
    holdDelayTimer = setTimeout(() => {
      didHoldRepeat = true;
      options.onStep(direction);
      holdIntervalTimer = setInterval(() => {
        if (options.isBlocked()) {
          stop();
          return;
        }
        options.onStep(direction);
      }, intervalMs);
    }, delayMs);
  }

  function handleClick(direction: 1 | -1): void {
    stop();
    if (didHoldRepeat) {
      didHoldRepeat = false;
      return;
    }
    options.onStep(direction);
  }

  return { start, stop, handleClick };
}

export function resolveBigDecimalNumericStep(options: {
  readonly stepString?: string | undefined;
  readonly explicitDisplayStep?: number | undefined;
  readonly mode: NumericInputMode;
  readonly scale: '100' | '1';
  readonly bigDecimalPrecision?: number | undefined;
}): string {
  if (options.stepString && parseBigDecimal(options.stepString)) return options.stepString;
  if (options.explicitDisplayStep !== undefined) return String(options.explicitDisplayStep);
  if (options.mode === 'percent' && options.scale === '1') return '1';
  if (options.bigDecimalPrecision !== undefined && options.bigDecimalPrecision > 0) {
    return `0.${'0'.repeat(options.bigDecimalPrecision - 1)}1`;
  }
  return '1';
}
