import type { ValueEnumMap } from '@svadmin/core';
import type { CascaderOption } from './Cascader.svelte';
import type { TreeSelectOption } from './TreeSelect.svelte';

export interface LightFilterOption {
  label: string;
  value: string | number;
  disabled?: boolean | undefined;
}

export interface LightFilterItem {
  key: string;
  label: string;
  placeholder?: string;
  type?:
    | 'select'
    | 'multiselect'
    | 'checkbox'
    | 'input'
    | 'date'
    | 'daterange'
    | 'number'
    | 'digitRange'
    | 'cascader'
    | 'treeSelect'
    | 'switch';
  options?: LightFilterOption[];
  treeOptions?: TreeSelectOption[];
  cascaderOptions?: CascaderOption[];
  valueEnum?: ValueEnumMap;
  allowClear?: boolean;
}
