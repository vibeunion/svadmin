import { ContextMenu as ContextMenuPrimitive } from 'bits-ui';
import Content from './context-menu-content.svelte';
import Portal from './context-menu-portal.svelte';

const Root = ContextMenuPrimitive.Root;
const Trigger = ContextMenuPrimitive.Trigger;
const Item = ContextMenuPrimitive.Item;
const Separator = ContextMenuPrimitive.Separator;
const Group = ContextMenuPrimitive.Group;
const GroupHeading = ContextMenuPrimitive.GroupHeading;

export { Root, Trigger, Portal, Content, Item, Separator, Group, GroupHeading };
