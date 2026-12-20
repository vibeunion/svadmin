import { createContext } from 'svelte';
import type { TabsClassNames } from '../../../recipes.js';
import type { ResolvedSemanticAnatomy, SemanticSlotsFor } from '../../../semantic-anatomy.js';
export type TabsVariant = "default" | "line" | "card" | "card-gutter" | "rounded" | "capsule" | "text";
export type TabsOrientation = "horizontal" | "vertical";
export type TabsPosition = "top" | "bottom" | "left" | "right";
export type TabsSize = "mini" | "small" | "default" | "large";

export interface TabsContextValue {
	readonly value: string;
	readonly variant?: TabsVariant | undefined;
	readonly orientation?: TabsOrientation | undefined;
	readonly tabPosition?: TabsPosition | undefined;
	readonly size?: TabsSize | undefined;
	readonly destroyOnHide?: boolean | undefined;
	readonly lazyload?: boolean | undefined;
	readonly classNames?: TabsClassNames | undefined;
	readonly anatomy?: ResolvedSemanticAnatomy<SemanticSlotsFor<'Tabs'>> | undefined;
	triggerId: (value: string) => string;
	contentId: (value: string) => string;
	select: (value: string) => void;
}

export const [getTabsContext, setTabsContext] = createContext<TabsContextValue>();
