import { getContext, setContext } from 'svelte';

export interface CheckCardGroupContextValue {
  readonly multiple: boolean;
  readonly disabled: boolean;
  readonly loading: boolean;
  readonly size: 'default' | 'small';
  isChecked: (val: unknown) => boolean;
  toggle: (val: unknown) => void;
}

export const CHECK_CARD_GROUP_KEY = Symbol('svadmin-check-card-group');

export function provideCheckCardGroup(value: CheckCardGroupContextValue): void {
  setContext(CHECK_CARD_GROUP_KEY, value);
}

export function useCheckCardGroup(): CheckCardGroupContextValue | undefined {
  return getContext<CheckCardGroupContextValue | undefined>(CHECK_CARD_GROUP_KEY);
}
