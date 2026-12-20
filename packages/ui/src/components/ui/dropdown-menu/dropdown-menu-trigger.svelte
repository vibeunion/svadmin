<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import { joinInlineStyles, type ResolvedSemanticAnatomy, type SemanticSlotsFor } from "../../../semantic-anatomy.js";
	import type { HTMLButtonAttributes } from "svelte/elements";
	import { getContext } from "svelte";

	type Props = WithElementRef<HTMLButtonAttributes, HTMLButtonElement>;

	let {
		ref = $bindable(null),
		class: className,
		style: styleProp,
		children,
		child,
		...restProps
	}: Props & { child?: import("svelte").Snippet<[{ props: Record<string, unknown> }]> } = $props();

	const toggle = getContext<() => void>("svadmin-dropdown-toggle");
	const getOpen = getContext<(() => boolean) | undefined>("svadmin-dropdown-open");
	const getTriggerMode = getContext<(() => "click" | "hover" | "contextMenu") | undefined>("svadmin-dropdown-trigger-mode");
	const setOpen = getContext<((next: boolean) => void) | undefined>("svadmin-dropdown-set-open");
	const contentBridge = getContext<{ node: HTMLElement | null } | undefined>("svadmin-dropdown-content");
	const hoverCtrl = getContext<{ cancelClose: () => void; scheduleClose: () => void } | undefined>("svadmin-dropdown-hover");
	const getAnatomy = getContext<(() => ResolvedSemanticAnatomy<SemanticSlotsFor<"Dropdown">>) | undefined>("svadmin-dropdown-anatomy");
	const anatomy = $derived(getAnatomy?.());

	function handleKeydown(e: KeyboardEvent) {
		if (e.defaultPrevented) return;
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			if (!getOpen?.()) setOpen?.(true);
			queueMicrotask(() => {
				const menu = contentBridge?.node;
				if (!menu) return;
				const items = Array.from(
					menu.querySelectorAll<HTMLElement>(':scope > [data-slot="dropdown-menu-item"]:not([disabled]), :scope > [data-slot="dropdown-menu-checkbox-item"]:not([disabled]), :scope > [data-slot="dropdown-menu-sub"] > [data-slot="dropdown-menu-sub-trigger"]:not([disabled]), [role="menuitem"]:not([disabled]), [role="menuitemcheckbox"]:not([disabled])')
				).filter((el) => !el.closest('[data-slot="dropdown-menu-sub-content"]'));
				if (items.length > 0) {
					(e.key === "ArrowUp" ? items[items.length - 1] : items[0])?.focus();
				}
			});
		}
		restProps.onkeydown?.(e as Parameters<NonNullable<typeof restProps.onkeydown>>[0]);
	}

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
	{@const mergedClass = cn(anatomy?.classes.trigger, className)}
	{@const mergedStyle = joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, anatomy?.styles.trigger)}
	{@render child({
		props: {
			...restProps,
			...(mergedClass ? { class: mergedClass } : {}),
			...(mergedStyle ? { style: mergedStyle } : {}),
			"data-slot": "dropdown-menu-trigger",
			onclick: handleClick,
			onmouseenter: handleMouseEnter,
			onmouseleave: handleMouseLeave,
			oncontextmenu: handleContextMenu,
			onkeydown: handleKeydown,
		},
	})}
{:else}
	<button
		bind:this={ref}
		data-slot="dropdown-menu-trigger"
		aria-haspopup="menu"
		aria-expanded={getOpen?.() ?? false}
		class={cn(anatomy?.classes.trigger, className)}
		style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, anatomy?.styles.trigger)}
		{...restProps}
		onclick={handleClick}
		onmouseenter={handleMouseEnter}
		onmouseleave={handleMouseLeave}
		oncontextmenu={handleContextMenu}
		onkeydown={handleKeydown}
	>
		{@render children?.()}
	</button>
{/if}
