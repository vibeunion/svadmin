<script lang="ts">
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { getContext } from "svelte";
	import { cn } from "../../../utils.js";
	import PopupPortal from "../popup-portal.svelte";
	import {
		POPOVER_TRIGGER_CONTEXT_KEY,
		type PopoverTriggerContextValue,
	} from "./popover-context.js";

	let {
		ref = $bindable(null),
		class: className,
		align = "center",
		sideOffset = 4,
		zIndex,
		onmouseenter: userMouseEnter,
		onmouseleave: userMouseLeave,
		...restProps
	}: PopoverPrimitive.ContentProps & { class?: string; zIndex?: number } = $props();

	const triggerCtx = getContext<PopoverTriggerContextValue | undefined>(POPOVER_TRIGGER_CONTEXT_KEY);
	const customAnchor = $derived(restProps.customAnchor);
	const anchor = $derived(typeof HTMLElement !== 'undefined' && customAnchor instanceof HTMLElement ? customAnchor : null);

	function handleMouseEnter(event: MouseEvent): void {
		if (triggerCtx?.getTrigger() === "hover") {
			triggerCtx.cancelClose();
		}
		(userMouseEnter as ((e: MouseEvent) => void) | undefined)?.(event);
	}

	function handleMouseLeave(event: MouseEvent): void {
		if (triggerCtx?.getTrigger() === "hover") {
			triggerCtx.scheduleClose();
		}
		(userMouseLeave as ((e: MouseEvent) => void) | undefined)?.(event);
	}
</script>

<PopupPortal kind="popover" {anchor}>
	<PopoverPrimitive.Content
		bind:ref
		{align}
		{sideOffset}
		style={zIndex !== undefined ? `z-index:${zIndex};` : undefined}
		class={cn("svadmin-popover-content", className)}
		onmouseenter={handleMouseEnter}
		onmouseleave={handleMouseLeave}
		{...restProps}
	/>
</PopupPortal>
