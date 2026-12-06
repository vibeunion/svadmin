import { getContext, setContext } from 'svelte';

export interface SheetContextValue {
  setMaskClosable: (value: boolean | undefined) => void;
}

const SHEET_CTX = Symbol('svadmin-sheet-context');

export function provideSheetContext(value: SheetContextValue): void {
  setContext(SHEET_CTX, value);
}

export function useOptionalSheetContext(): SheetContextValue | undefined {
  return getContext<SheetContextValue | undefined>(SHEET_CTX);
}
