import type { Component, ComponentProps } from 'svelte';
import DrawerComponent from './Drawer.svelte';
import * as SheetPrimitives from './ui/sheet/index.js';

type DrawerBaseComponent = Component<ComponentProps<typeof DrawerComponent>>;

export const Drawer: DrawerBaseComponent & typeof SheetPrimitives = Object.assign(
  DrawerComponent as DrawerBaseComponent,
  SheetPrimitives,
);
