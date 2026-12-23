export type AsyncFieldValidator = (
  value: unknown,
  signal: AbortSignal,
) => Promise<string | null | undefined>;

export interface DebouncedAsyncFieldValidatorOptions {
  validator: AsyncFieldValidator;
  validateDebounceMs?: number | undefined;
  debounceMs?: number | undefined;
}

export interface DebouncedAsyncFieldValidator {
  validate: (value: unknown) => Promise<string | null | undefined>;
  cancel: () => void;
  isPending: () => boolean;
}

type PendingResolver = (value: string | null | undefined) => void;

function normalizeDelay(value: number | undefined): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value);
}

export function createDebouncedAsyncFieldValidator(
  validatorOrOptions: AsyncFieldValidator | DebouncedAsyncFieldValidatorOptions,
  maybeDebounceMs?: number,
): DebouncedAsyncFieldValidator {
  const validator: AsyncFieldValidator = typeof validatorOrOptions === 'function'
    ? validatorOrOptions
    : validatorOrOptions.validator;
  const debounceMs = normalizeDelay(
    typeof validatorOrOptions === 'function'
      ? maybeDebounceMs
      : (validatorOrOptions.validateDebounceMs ?? validatorOrOptions.debounceMs ?? maybeDebounceMs),
  );

  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let pending = false;
  let sequence = 0;
  let pendingResolver: PendingResolver | undefined;

  function settlePending(value: string | null | undefined): void {
    const resolver = pendingResolver;
    pendingResolver = undefined;
    resolver?.(value);
  }

  function cancel(): void {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (controller) {
      controller.abort();
      controller = undefined;
    }
    sequence += 1;
    pending = false;
    settlePending(null);
  }

  function validate(value: unknown): Promise<string | null | undefined> {
    cancel();
    const token = sequence;
    pending = true;
    return new Promise((resolve) => {
      pendingResolver = (result) => resolve(result);

      const execute = async (): Promise<void> => {
        timer = undefined;
        if (token !== sequence) {
          settlePending(null);
          return;
        }
        const nextController = new AbortController();
        controller = nextController;
        try {
          const result = await validator(value, nextController.signal);
          if (token !== sequence || nextController.signal.aborted) {
            settlePending(null);
            return;
          }
          pending = false;
          settlePending(result ?? null);
        } catch (error) {
          if (token !== sequence || nextController.signal.aborted) {
            settlePending(null);
            return;
          }
          pending = false;
          const message = error instanceof Error ? error.message : String(error);
          settlePending(message);
        } finally {
          if (controller === nextController) controller = undefined;
          if (token === sequence) pending = false;
        }
      };

      if (debounceMs > 0) {
        timer = setTimeout(() => {
          void execute();
        }, debounceMs);
      } else {
        void execute();
      }
    });
  }

  return {
    validate,
    cancel,
    isPending: () => pending,
  };
}
