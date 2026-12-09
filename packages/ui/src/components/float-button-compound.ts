import type { Component, ComponentProps } from 'svelte';
import FloatButtonBase from './FloatButton.svelte';
import FloatButtonGroup from './FloatButtonGroup.svelte';
import FloatButtonBackTop from './FloatButtonBackTop.svelte';

type FloatButtonBaseComponent = Component<ComponentProps<typeof FloatButtonBase>>;

export const FloatButton: FloatButtonBaseComponent & {
  Group: typeof FloatButtonGroup;
  BackTop: typeof FloatButtonBackTop;
} = Object.assign(FloatButtonBase as FloatButtonBaseComponent, {
  Group: FloatButtonGroup,
  BackTop: FloatButtonBackTop,
});
