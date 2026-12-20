export type PopoverTriggerAction = "click" | "hover" | "focus" | "contextMenu";
export type PopoverTriggerMode = PopoverTriggerAction | PopoverTriggerAction[];

import type { ResolvedSemanticAnatomy, SemanticSlotsFor } from "../../../semantic-anatomy.js";

export const POPOVER_TRIGGER_CONTEXT_KEY = "svadmin-popover-trigger";

export interface PopoverTriggerContextValue {
	getTrigger: () => PopoverTriggerMode;
	hasTrigger: (action: PopoverTriggerAction) => boolean;
	setOpen: (next: boolean) => void;
	cancelClose: () => void;
	scheduleClose: () => void;
	scheduleOpen: () => void;
	setContentNode: (node: HTMLElement | null) => void;
	notifyContentFocusOut: (event: FocusEvent) => void;
	notifyContentMouseEnter: () => void;
	notifyContentMouseLeave: () => void;
	getAnatomy?: () => ResolvedSemanticAnatomy<SemanticSlotsFor<"Popover">> | undefined;
}
