import type { Component, ComponentProps } from 'svelte';
import LayoutPrimitiveBase from './LayoutPrimitive.svelte';
import LayoutHeader from './LayoutHeader.svelte';
import LayoutSider from './LayoutSider.svelte';
import LayoutContent from './LayoutContent.svelte';
import LayoutFooter from './LayoutFooter.svelte';

type LayoutPrimitiveComponent = Component<ComponentProps<typeof LayoutPrimitiveBase>>;

export const LayoutPrimitive: LayoutPrimitiveComponent & {
  Header: typeof LayoutHeader;
  Sider: typeof LayoutSider;
  Content: typeof LayoutContent;
  Footer: typeof LayoutFooter;
} = Object.assign(LayoutPrimitiveBase as LayoutPrimitiveComponent, {
  Header: LayoutHeader,
  Sider: LayoutSider,
  Content: LayoutContent,
  Footer: LayoutFooter,
});
