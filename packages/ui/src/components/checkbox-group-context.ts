export interface CheckboxGroupContextValue<T extends string | number = string | number> {
  isSelected: (value: T) => boolean;
  toggle: (value: T, checked: boolean) => void;
  readonly disabled: boolean;
}

export const CHECKBOX_GROUP_CONTEXT_KEY = Symbol('svadmin-checkbox-group-context');
