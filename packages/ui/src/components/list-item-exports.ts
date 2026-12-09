import ListItemComponent from './ListItem.svelte';
import type { ListItem as ListItemRecord } from './ItemList.svelte';

export const ListItem = ListItemComponent;
export type ListItem = ListItemRecord;
export type ListItemData = ListItemRecord;
