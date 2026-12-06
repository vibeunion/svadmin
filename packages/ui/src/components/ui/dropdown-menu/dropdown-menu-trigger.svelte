<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLButtonAttributes } from "svelte/elements";
	import { getContext } from "svelte";

	type Props = WithElementRef<HTMLButtonAttributes, HTMLButtonElement>;

	let {
		ref = $bindable(null),
		class: className,
		children,
		child,
		...restProps
	}: Props & { child?: import("svelte").Snippet<[{ props: Record<string, unknown> }]> } = $props();

	const toggle = getContext<() => void>("svadmin-dropdown-toggle");
	const getTriggerMode = getContext<(() => "click" | "hover" | "contextMenu") | undefined>("svadmin-dropdown-trigger-mode");
	const setOpen = getContext<((next: boolean) => void) | undefined>("svadmin-dropdown-set-open");
	const hoverCtrl = getContext<{ cancelClose: () => void; scheduleClose: () => void } | undefined>("svadmin-dropdown-hover");

	function handleClick(e: MouseEvent) {
		const mode = getTriggerMode?.() ?? "click";
		if (mode === "contextMenu") {
			e.preventDefault();
			return;
		}
		if (mode === "hover") {
			restProps.onclick?.(e as Parameters<NonNullable<typeof restProps.onclick>>[0]);
			return;
		}
		e.stopPropagation();
		toggle?.();
		restProps.onclick?.(e as Parameters<NonNullable<typeof restProps.onclick>>[0]);
	}

	function handleMouseEnter(e: MouseEvent) {
		if ((getTriggerMode?.() ?? "click") === "hover") {
			hoverCtrl?.cancelClose();
			setOpen?.(true);
		}
		restProps.onmouseenter?.(e as Parameters<NonNullable<typeof restProps.onmouseenter>>[0]);
	}

	function handleMouseLeave(e: MouseEvent) {
		if ((getTriggerMode?.() ?? "click") === "hover") {
			hoverCtrl?.scheduleClose();
		}
		restProps.onmouseleave?.(e as Parameters<NonNullable<typeof restProps.onmouseleave>>[0]);
	}

	function handleContextMenu(e: MouseEvent) {
		if ((getTriggerMode?.() ?? "click") === "contextMenu") {
			e.preventDefault();
			e.stopPropagation();
			setOpen?.(true);
		}
		restProps.oncontextmenu?.(e as Parameters<NonNullable<typeof restProps.oncontextmenu>>[0]);
	}
</script>

{#if child}
	{@render child({
		props: {
			...restProps,
			class: cn(className),
			"data-slot": "dropdown-menu-trigger",
			onclick: handleClick,
			onmouseenter: handleMouseEnter,
			onmouseleave: handleMouseLeave,
			oncontextmenu: handleContextMenu,
		},
	})}
{:else}
	<button
		bind:this={ref}
		data-slot="dropdown-menu-trigger"
		class={cn(className)}
		{...restProps}
		onclick={handleClick}
		onmouseenter={handleMouseEnter}
		onmouseleave={handleMouseLeave}
		oncontextmenu={handleContextMenu}
	>
		{@render children?.()}
	</button>
{/if}
