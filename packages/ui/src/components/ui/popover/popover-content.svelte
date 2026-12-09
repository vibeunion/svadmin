<script lang="ts">
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { getContext, type ComponentProps } from "svelte";
	import { cn, type WithoutChildrenOrChild } from "../../../utils.js";
	import PopupPortal from "../popup-portal.svelte";
	import {
		POPOVER_TRIGGER_CONTEXT_KEY,
		type PopoverTriggerContextValue,
	} from "./popover-context.js";
	import { buildWatermarkOverlayStyle, getWatermarkContext } from "../../watermark-context.js";

	let {
		ref = $bindable(null),
		class: className,
		align = "center",
		sideOffset = 4,
		zIndex,
		showArrow = true,
		portalProps,
		onmouseenter: userMouseEnter,
		onmouseleave: userMouseLeave,
		onfocusin: userFocusIn,
		onfocusout: userFocusOut,
		child,
		children,
		...restProps
	}: PopoverPrimitive.ContentProps & {
		class?: string;
		zIndex?: number;
		showArrow?: boolean;
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof PopupPortal>> | undefined;
	} = $props();

	const triggerCtx = getContext<PopoverTriggerContextValue | undefined>(POPOVER_TRIGGER_CONTEXT_KEY);
	const watermarkGetter = getWatermarkContext();
	const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));
	const customAnchor = $derived(restProps.customAnchor);
	const anchor = $derived(typeof HTMLElement !== 'undefined' && customAnchor instanceof HTMLElement ? customAnchor : null);

	$effect(() => {
		triggerCtx?.setContentNode(ref);
		return () => {
			triggerCtx?.setContentNode(null);
		};
	});

	function handleMouseEnter(event: MouseEvent): void {
		if (triggerCtx?.hasTrigger?.("hover") ?? triggerCtx?.getTrigger() === "hover") {
			triggerCtx.notifyContentMouseEnter();
		}
		(userMouseEnter as ((e: MouseEvent) => void) | undefined)?.(event);
	}

	function handleMouseLeave(event: MouseEvent): void {
		if (triggerCtx?.hasTrigger?.("hover") ?? triggerCtx?.getTrigger() === "hover") {
			triggerCtx.notifyContentMouseLeave();
		}
		(userMouseLeave as ((e: MouseEvent) => void) | undefined)?.(event);
	}

	function handleFocusIn(event: FocusEvent): void {
		if (triggerCtx?.hasTrigger?.("focus")) {
			triggerCtx.cancelClose();
		}
		(userFocusIn as ((e: FocusEvent) => void) | undefined)?.(event);
	}

	function handleFocusOut(event: FocusEvent): void {
		triggerCtx?.notifyContentFocusOut?.(event);
		(userFocusOut as ((e: FocusEvent) => void) | undefined)?.(event);
	}
</script>

<PopupPortal kind="popover" {anchor} {...portalProps}>
	{#if child}
		<PopoverPrimitive.Content
			bind:ref
			{align}
			{sideOffset}
			data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
			style={zIndex !== undefined ? `z-index:${zIndex};` : undefined}
			class={cn("svadmin-popover-content relative", className)}
			onmouseenter={handleMouseEnter}
			onmouseleave={handleMouseLeave}
			onfocusin={handleFocusIn}
			onfocusout={handleFocusOut}
			{child}
			{...restProps}
		/>
	{:else}
		<PopoverPrimitive.Content
			bind:ref
			{align}
			{sideOffset}
			data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
			style={zIndex !== undefined ? `z-index:${zIndex};` : undefined}
			class={cn("svadmin-popover-content relative", className)}
			onmouseenter={handleMouseEnter}
			onmouseleave={handleMouseLeave}
			onfocusin={handleFocusIn}
			onfocusout={handleFocusOut}
			{...restProps}
		>
			{@render children?.()}
			{#if watermarkOverlayStyle}
				<div
					data-svadmin-watermark
					data-svadmin-watermark-overlay="true"
					aria-hidden="true"
					class="pointer-events-none absolute inset-0 select-none"
					style={watermarkOverlayStyle}
				></div>
			{/if}
			{#if showArrow}
				<PopoverPrimitive.Arrow class="fill-popover text-border" />
			{/if}
		</PopoverPrimitive.Content>
	{/if}
</PopupPortal>
