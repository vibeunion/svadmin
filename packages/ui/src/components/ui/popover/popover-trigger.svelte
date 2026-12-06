<script lang="ts">
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { getContext } from "svelte";
	import {
		POPOVER_TRIGGER_CONTEXT_KEY,
		type PopoverTriggerContextValue,
	} from "./popover-context.js";

	let {
		ref = $bindable(null),
		children,
		child: childProp,
		onmouseenter: userMouseEnter,
		onmouseleave: userMouseLeave,
		oncontextmenu: userContextMenu,
		onclick: userClick,
		...restProps
	}: PopoverPrimitive.TriggerProps = $props();

	const triggerCtx = getContext<PopoverTriggerContextValue | undefined>(POPOVER_TRIGGER_CONTEXT_KEY);

	function handleMouseEnter(event: MouseEvent): void {
		if (triggerCtx?.getTrigger() === "hover") {
			triggerCtx.cancelClose();
			triggerCtx.scheduleOpen();
		}
		(userMouseEnter as ((e: MouseEvent) => void) | undefined)?.(event);
	}

	function handleMouseLeave(event: MouseEvent): void {
		if (triggerCtx?.getTrigger() === "hover") {
			triggerCtx.scheduleClose();
		}
		(userMouseLeave as ((e: MouseEvent) => void) | undefined)?.(event);
	}

	function handleContextMenu(event: MouseEvent): void {
		if (triggerCtx?.getTrigger() === "contextMenu") {
			event.preventDefault();
			triggerCtx.setOpen(true);
		}
		(userContextMenu as ((e: MouseEvent) => void) | undefined)?.(event);
	}

	function handleClick(event: MouseEvent): void {
		if (triggerCtx?.getTrigger() === "contextMenu") {
			event.preventDefault();
			return;
		}
		(userClick as ((e: MouseEvent) => void) | undefined)?.(event);
	}
</script>

{#if childProp}
	<PopoverPrimitive.Trigger
		bind:ref
		onmouseenter={handleMouseEnter}
		onmouseleave={handleMouseLeave}
		oncontextmenu={handleContextMenu}
		onclick={handleClick}
		{...restProps}
	>
		{#snippet child({ props })}
			{@render childProp({
				props: {
					...props,
					onmouseenter: (e: MouseEvent) => {
						(props['onmouseenter'] as ((ev: MouseEvent) => void) | undefined)?.(e);
						handleMouseEnter(e);
					},
					onmouseleave: (e: MouseEvent) => {
						(props['onmouseleave'] as ((ev: MouseEvent) => void) | undefined)?.(e);
						handleMouseLeave(e);
					},
					oncontextmenu: (e: MouseEvent) => {
						(props['oncontextmenu'] as ((ev: MouseEvent) => void) | undefined)?.(e);
						handleContextMenu(e);
					},
					onclick: (e: MouseEvent) => {
						if (triggerCtx?.getTrigger() === "contextMenu") {
							e.preventDefault();
							return;
						}
						(props['onclick'] as ((ev: MouseEvent) => void) | undefined)?.(e);
						(userClick as ((ev: MouseEvent) => void) | undefined)?.(e);
					},
				},
			})}
		{/snippet}
	</PopoverPrimitive.Trigger>
{:else}
	<PopoverPrimitive.Trigger
		bind:ref
		onmouseenter={handleMouseEnter}
		onmouseleave={handleMouseLeave}
		oncontextmenu={handleContextMenu}
		onclick={handleClick}
		{...restProps}
	>
		{@render children?.()}
	</PopoverPrimitive.Trigger>
{/if}
