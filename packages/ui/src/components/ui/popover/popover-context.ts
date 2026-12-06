export type PopoverTriggerMode = "click" | "hover" | "contextMenu";

export const POPOVER_TRIGGER_CONTEXT_KEY = "svadmin-popover-trigger";

export interface PopoverTriggerContextValue {
	getTrigger: () => PopoverTriggerMode;
	setOpen: (next: boolean) => void;
	cancelClose: () => void;
	scheduleClose: () => void;
	scheduleOpen: () => void;
}
