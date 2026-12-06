import type { ValueEnumMap } from '@svadmin/core';

export interface LightFilterOption {
  label: string;
  value: string | number;
}

export interface LightFilterItem {
  key: string;
  label: string;
  placeholder?: string;
  type?: 'select' | 'input' | 'date';
  options?: LightFilterOption[];
  valueEnum?: ValueEnumMap;
  allowClear?: boolean;
}
