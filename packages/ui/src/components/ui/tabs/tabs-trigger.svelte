<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import { joinInlineStyles } from "../../../semantic-anatomy.js";
	import type { HTMLButtonAttributes } from "svelte/elements";
	import { isRtlDirection, useComponentConfig } from "../../component-config.js";
	import { getTabsContext, type TabsSize } from "./tabs-context.svelte.js";

	type Props = WithElementRef<HTMLButtonAttributes, HTMLButtonElement> & {
		value: string;
		active?: boolean;
		disabled?: boolean;
		size?: TabsSize;
	};

	let {
		ref = $bindable(null),
		value,
		active,
		disabled = false,
		size: sizeProp,
		onclick,
		onkeydown,
		tabindex,
		class: className,
		style: styleProp,
		children,
		...restProps
	}: Props = $props();

	const config = useComponentConfig();
	const tabs = getTabsContext();
	const isActive = $derived(active ?? tabs.value === value);
	const size = $derived(sizeProp ?? tabs.size ?? "default");
	const resolvedId = $derived(typeof restProps.id === "string" && restProps.id ? restProps.id : tabs.triggerId(value));
	const controlsId = $derived(tabs.contentId(value));
	type ButtonMouseEvent = MouseEvent & { currentTarget: EventTarget & HTMLButtonElement };
	type ButtonKeyboardEvent = KeyboardEvent & { currentTarget: EventTarget & HTMLButtonElement };

	function handleClick(event: ButtonMouseEvent) {
		if (disabled) return;
		onclick?.(event);
		if (!event.defaultPrevented) tabs.select(value);
	}

	function handleKeydown(event: ButtonKeyboardEvent) {
		if (disabled) return;
		onkeydown?.(event);
		if (event.defaultPrevented) return;

		const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
		if (!keys.includes(event.key)) return;

		const tabList = event.currentTarget.closest('[role="tablist"]');
		if (!tabList) return;
		const triggers: HTMLButtonElement[] = Array.from(
			tabList.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)')
		);
		const currentIndex = triggers.indexOf(event.currentTarget);
		if (currentIndex === -1 || triggers.length === 0) return;

		const rtl = isRtlDirection(event.currentTarget, config.direction);
		const nextKey = rtl ? "ArrowLeft" : "ArrowRight";
		const nextIndex = event.key === "Home"
			? 0
			: event.key === "End"
				? triggers.length - 1
				: event.key === nextKey || event.key === "ArrowDown"
					? (currentIndex + 1) % triggers.length
					: (currentIndex - 1 + triggers.length) % triggers.length;

		event.preventDefault();
		triggers[nextIndex]?.focus();
		triggers[nextIndex]?.click();
	}
</script>

<button
	bind:this={ref}
	type="button"
	role="tab"
	id={resolvedId}
	aria-controls={controlsId}
	data-slot="tabs-trigger"
	data-state={isActive ? "active" : "inactive"}
	data-size={size}
	data-disabled={disabled ? "" : undefined}
	disabled={disabled}
	aria-selected={isActive}
	tabindex={tabindex ?? (isActive ? 0 : -1)}
	class={cn(
		"svadmin-tabs-trigger [.layout-clean-flat_[data-svadmin-main]_&]:min-w-0 [.layout-clean-flat_[data-svadmin-main]_&]:max-w-full [.layout-clean-flat_[data-svadmin-main]_&]:truncate inline-flex cursor-pointer touch-manipulation [-webkit-tap-highlight-color:transparent] items-center justify-center gap-1.5 rounded-md border-0 bg-transparent px-2.5 py-1 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none transition-[color,background-color,box-shadow] duration-[var(--svadmin-duration-1,100ms)] ease-[var(--svadmin-easing-standard,ease)] hover:enabled:text-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-[var(--svadmin-shadow-control)] [&_svg]:size-4 [&_svg]:shrink-0 [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)]",
		size === "mini" && "py-0.5 text-[length:var(--svadmin-text-caption)]",
		size === "small" && "py-1 text-[length:var(--svadmin-text-label)]",
		size === "large" && "py-2 text-[length:var(--svadmin-text-section)]",
		tabs?.variant === "capsule" &&
			"relative rounded-[var(--border-radius-small,2px)] px-3 py-1 data-[state=active]:bg-card data-[state=active]:font-medium data-[state=active]:text-primary data-[state=active]:shadow-none [[data-state=inactive]+&[data-state=inactive]]:before:absolute [[data-state=inactive]+&[data-state=inactive]]:before:start-0 [[data-state=inactive]+&[data-state=inactive]]:before:top-1/2 [[data-state=inactive]+&[data-state=inactive]]:before:h-3.5 [[data-state=inactive]+&[data-state=inactive]]:before:w-px [[data-state=inactive]+&[data-state=inactive]]:before:-translate-y-1/2 [[data-state=inactive]+&[data-state=inactive]]:before:bg-[var(--svadmin-fill-3,var(--border))] [[data-state=inactive]+&[data-state=inactive]]:before:content-['']",
		tabs?.variant === "line" &&
			"relative mx-0 h-full hover:enabled:data-[state=inactive]:bg-[var(--svadmin-fill-2,var(--muted))] hover:enabled:data-[state=inactive]:text-foreground rounded-t-[var(--radius-sm)] rounded-b-none border-b-0 bg-transparent px-3 py-0 text-[length:var(--svadmin-text-body)] font-normal leading-[1.5715] text-muted-foreground shadow-none in-data-[orientation=vertical]:h-auto in-data-[orientation=vertical]:min-h-[var(--svadmin-control-h)] in-data-[orientation=vertical]:justify-start in-data-[orientation=vertical]:rounded-none in-data-[orientation=vertical]:px-3 in-data-[orientation=vertical]:py-1.5 data-[state=active]:bg-transparent data-[state=active]:font-medium data-[state=active]:text-primary data-[state=active]:shadow-none after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-t-[var(--radius-sm)] after:bg-primary after:opacity-0 after:scale-x-0 after:origin-center after:transition-[transform,opacity] after:duration-[var(--svadmin-duration-2,200ms)] after:ease-[var(--svadmin-easing-standard,ease)] after:content-[''] data-[state=active]:after:opacity-100 data-[state=active]:after:scale-x-100 in-data-[tab-position=bottom]:after:-top-px in-data-[tab-position=bottom]:after:bottom-auto in-data-[tab-position=bottom]:after:rounded-t-none in-data-[tab-position=bottom]:after:rounded-b-[var(--radius-sm)] in-data-[orientation=vertical]:after:inset-y-0 in-data-[orientation=vertical]:after:start-auto in-data-[orientation=vertical]:after:-end-px in-data-[orientation=vertical]:after:bottom-auto in-data-[orientation=vertical]:after:h-auto in-data-[orientation=vertical]:after:w-0.5 in-data-[orientation=vertical]:after:rounded-ss-[var(--radius-sm)] in-data-[orientation=vertical]:after:rounded-es-[var(--radius-sm)] in-data-[orientation=vertical]:after:rounded-se-none in-data-[orientation=vertical]:after:rounded-ee-none in-data-[orientation=vertical]:after:scale-x-100 in-data-[orientation=vertical]:after:scale-y-0 in-data-[orientation=vertical]:data-[state=active]:after:scale-y-100 in-data-[orientation=vertical]:in-data-[tab-position=right]:after:-start-px in-data-[orientation=vertical]:in-data-[tab-position=right]:after:end-auto in-data-[orientation=vertical]:in-data-[tab-position=right]:after:rounded-ss-none in-data-[orientation=vertical]:in-data-[tab-position=right]:after:rounded-es-none in-data-[orientation=vertical]:in-data-[tab-position=right]:after:rounded-se-[var(--radius-sm)] in-data-[orientation=vertical]:in-data-[tab-position=right]:after:rounded-ee-[var(--radius-sm)]",
		tabs?.variant === "card" &&
			"relative rounded-t-[var(--border-radius-small,2px)] rounded-b-none border border-border bg-[var(--svadmin-fill-2,var(--muted))] shadow-none not-first:-ms-px data-[state=active]:z-[1] data-[state=active]:-mb-px data-[state=active]:border-b-card data-[state=active]:bg-card data-[state=active]:text-primary",
		tabs?.variant === "card-gutter" &&
			"rounded-t-[var(--border-radius-small,2px)] rounded-b-none border border-b-0 border-border bg-[var(--svadmin-fill-2,var(--muted))] px-4 py-1.5 data-[state=active]:-mb-px data-[state=active]:border-b-card data-[state=active]:bg-card data-[state=active]:pb-[7px] data-[state=active]:text-primary data-[state=active]:shadow-none",
		tabs?.variant === "text" &&
			"rounded-[var(--border-radius-small,2px)] bg-transparent px-2 py-1 data-[state=active]:bg-transparent data-[state=active]:font-medium data-[state=active]:text-primary data-[state=active]:shadow-none",
		tabs?.variant === "rounded" &&
			"h-7 rounded-full bg-transparent px-3 hover:enabled:data-[state=inactive]:bg-[var(--svadmin-fill-2,var(--muted))] hover:enabled:data-[state=inactive]:text-foreground data-[state=active]:bg-[var(--primary-light-1,color-mix(in_srgb,var(--primary)_14%,transparent))] data-[state=active]:font-medium data-[state=active]:text-primary data-[state=active]:shadow-none",
		tabs?.classNames?.trigger,
		className,
	)}
	style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, tabs?.anatomy?.styles.trigger)}
	{...restProps}
	onclick={handleClick}
	onkeydown={handleKeydown}
>
	{@render children?.()}
</button>
