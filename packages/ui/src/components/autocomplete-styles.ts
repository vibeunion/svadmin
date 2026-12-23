import type { ControlVariant } from './component-config.js';
import { cn } from '../utils.js';

export type AutoCompleteSize = 'mini' | 'small' | 'compact' | 'default' | 'large';
export type AutoCompleteStatus = 'normal' | 'error' | 'warning' | 'success';

export function resolveAutoCompleteOptionClass(options: {
  readonly disabled?: boolean | undefined;
  readonly isSelected: boolean;
  readonly isActive: boolean;
  readonly slotClass?: string | undefined;
}): string {
  return cn(
    'autocomplete-option flex h-9 w-full items-center rounded-none border-0 px-3 text-start text-sm transition-colors select-none',
    options.disabled
      ? 'cursor-not-allowed bg-transparent text-[var(--svadmin-text-4)] opacity-100'
      : cn(
          'cursor-pointer text-foreground',
          options.isSelected
            ? 'bg-[var(--svadmin-fill-2)] font-medium'
            : options.isActive
              ? 'active bg-[var(--svadmin-fill-2)]'
              : 'bg-transparent hover:bg-[var(--svadmin-fill-2)]',
        ),
    options.slotClass,
  );
}

export function resolveAutoCompleteInputClass(options: {
  readonly size: AutoCompleteSize;
  readonly variant: ControlVariant | undefined;
  readonly status: AutoCompleteStatus;
  readonly open: boolean;
  readonly disabled: boolean;
  readonly slotClass?: string | undefined;
}): string {
  const { size, variant, status, open, disabled, slotClass } = options;
  return cn(
    'w-full box-border border text-foreground placeholder:text-muted-foreground outline-none transition-colors',
    size === 'mini'
      ? 'h-6 px-2 pe-7 text-xs'
      : size === 'small' || size === 'compact'
        ? 'h-7 px-2.5 pe-7 text-xs'
        : size === 'large'
          ? 'h-9 px-3.5 pe-8 text-sm'
          : 'h-8 px-3 pe-8 text-sm',
    variant === 'underlined' ? 'rounded-none border-0 border-b px-0' : 'rounded-[2px]',
    disabled
      ? 'cursor-not-allowed border-transparent bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] opacity-100'
      : variant === 'outlined'
        ? cn(
            'bg-card focus:border-[var(--ring)]',
            status === 'error'
              ? 'border-destructive focus:border-destructive'
              : status === 'warning'
                ? 'border-warning focus:border-warning'
                : 'border-input',
          )
        : variant === 'borderless'
          ? 'border-transparent bg-transparent'
          : variant === 'underlined'
            ? cn(
                'bg-transparent focus:border-b-[var(--ring)]',
                status === 'error' ? 'border-b-destructive' : status === 'warning' ? 'border-b-warning' : 'border-b-input',
              )
            : status === 'error'
              ? cn(
                  open ? 'border-destructive bg-card' : 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)]',
                  'focus:border-destructive focus:bg-card',
                )
              : status === 'warning'
                ? cn(
                    open ? 'border-warning bg-card' : 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)]',
                    'focus:border-warning focus:bg-card',
                  )
                : cn(
                    open ? 'border-[var(--ring)] bg-card' : 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)]',
                    'focus:border-[var(--ring)] focus:bg-card',
                  ),
    slotClass,
  );
}
