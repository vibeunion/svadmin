import type { Component } from "svelte";
import { Popover as PopoverPrimitive } from "bits-ui";
import RawRoot from "./popover.svelte";
import RawTrigger from "./popover-trigger.svelte";
import RawContent from "./popover-content.svelte";
import type { PopoverTriggerMode } from "./popover-context.js";

const Root = RawRoot as unknown as Component<
	PopoverPrimitive.RootProps & {
		trigger?: PopoverTriggerMode;
		openDelay?: number;
		closeDelay?: number;
	},
	Record<string, never>,
	"open"
>;
const Trigger = RawTrigger as unknown as typeof PopoverPrimitive.Trigger;
const Close = PopoverPrimitive.Close;
const Content = RawContent as unknown as typeof PopoverPrimitive.Content;

export {
	Root,
	Trigger,
	Close,
	Content,
};
export type { PopoverTriggerMode };
