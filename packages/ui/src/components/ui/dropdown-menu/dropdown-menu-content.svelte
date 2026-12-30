<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type ResolvedSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import type { HTMLAttributes } from "svelte/elements";
	import { getContext } from "svelte";
	import {
		resolvePositionTryFallbacks,
		sanitizeCssAnchorToken,
		supportsCssAnchorPositioning,
	} from "../../../anchor-positioning.js";
	import PopupPortal from "../popup-portal.svelte";
	import { hasComponentConfig, isRtlDirection, useComponentConfig } from "../../component-config.js";
	import { useParentOverlayZIndex } from "../../../z-index-context.js";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		align?: "start" | "center" | "end";
		/** 挂到 getPopupContainer，默认 document.body，避免表格等 overflow 容器裁切菜单。 */
		portal?: boolean;
		popupMaxHeight?: number | string | undefined;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Dropdown">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Dropdown">> | undefined;
	};

	let {
		ref = $bindable(null),
		align = "end",
		portal = true,
		popupMaxHeight,
		classNames,
		styles: slotStyles,
		class: className,
		style: styleProp,
		children,
		...restProps
	}: Props = $props();

	const resolvedMaxHeight = $derived(
		typeof popupMaxHeight === "number" ? `${popupMaxHeight}px` : popupMaxHeight,
	);

	const config = useComponentConfig();
	const configProvided = hasComponentConfig();
	const parentZIndex = useParentOverlayZIndex();
	const getOpen = getContext<() => boolean>("svadmin-dropdown-open");
	const setOpen = getContext<((next: boolean) => void) | undefined>("svadmin-dropdown-set-open");
	const getRoot = getContext<(() => HTMLElement | null) | undefined>("svadmin-dropdown-root");
	const contentBridge = getContext<{ node: HTMLElement | null } | undefined>("svadmin-dropdown-content");
	const getTriggerMode = getContext<(() => "click" | "hover" | "contextMenu") | undefined>("svadmin-dropdown-trigger-mode");
	const hoverCtrl = getContext<{ cancelClose: () => void; scheduleClose: () => void } | undefined>("svadmin-dropdown-hover");
	const getAnatomy = getContext<(() => ResolvedSemanticAnatomy<SemanticSlotsFor<"Dropdown">>) | undefined>("svadmin-dropdown-anatomy");
	const rootAnatomy = $derived(getAnatomy?.());
	const localAnatomy = $derived(
		resolveSemanticAnatomy({
			component: "Dropdown",
			props: { align, portal },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);
	let isOpen = $derived(getOpen?.() ?? true);

	function getDirectMenuItems(container: HTMLElement): HTMLElement[] {
		return Array.from(
			container.querySelectorAll<HTMLElement>(
				'[role="menuitem"]:not([disabled]):not([aria-disabled="true"]), [role="menuitemcheckbox"]:not([disabled]):not([aria-disabled="true"]), [data-slot="dropdown-menu-item"]:not([disabled]):not([aria-disabled="true"]), [data-slot="dropdown-menu-checkbox-item"]:not([disabled]):not([aria-disabled="true"]), [data-slot="dropdown-menu-sub-trigger"]:not([disabled]):not([aria-disabled="true"])',
			),
		).filter((el) => el.closest('[role="menu"]') === container);
	}

	function handleMenuKeydown(e: KeyboardEvent) {
		if (e.defaultPrevented) return;
		const container = ref;
		if (!container) return;
		const items = getDirectMenuItems(container);
		const active = document.activeElement as HTMLElement | null;
		const idx = active ? items.indexOf(active) : -1;
		if (e.key === "ArrowDown") {
			e.preventDefault();
			if (items.length > 0) items[(idx + 1) % items.length]?.focus();
		} else if (e.key === "ArrowUp") {
			e.preventDefault();
			if (items.length > 0) items[(idx - 1 + items.length) % items.length]?.focus();
		} else if (e.key === "Home") {
			e.preventDefault();
			items[0]?.focus();
		} else if (e.key === "End") {
			e.preventDefault();
			items[items.length - 1]?.focus();
		} else if (
			e.key === (isRtlDirection(container, config.direction) ? "ArrowLeft" : "ArrowRight") &&
			active?.dataset["slot"] === "dropdown-menu-sub-trigger"
		) {
			e.preventDefault();
			const subWrap = active.closest('[data-slot="dropdown-menu-sub"]');
			if (active.getAttribute("aria-expanded") !== "true") {
				active.click();
			}
			queueMicrotask(() => {
				const subMenu = subWrap?.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]');
				if (subMenu) getDirectMenuItems(subMenu)[0]?.focus();
			});
		} else if (e.key === "Escape") {
			e.preventDefault();
			setOpen?.(false);
			getRoot?.()?.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]')?.focus();
		}
		restProps.onkeydown?.(e as Parameters<NonNullable<typeof restProps.onkeydown>>[0]);
	}

	function handleMouseEnter(e: MouseEvent) {
		if ((getTriggerMode?.() ?? "click") === "hover") {
			hoverCtrl?.cancelClose();
		}
		restProps.onmouseenter?.(e as Parameters<NonNullable<typeof restProps.onmouseenter>>[0]);
	}

	function handleMouseLeave(e: MouseEvent) {
		if ((getTriggerMode?.() ?? "click") === "hover") {
			hoverCtrl?.scheduleClose();
		}
		restProps.onmouseleave?.(e as Parameters<NonNullable<typeof restProps.onmouseleave>>[0]);
	}

	const anchorUid = $props.id();
	const dropdownAnchorToken = $derived(sanitizeCssAnchorToken(`dropdown-${anchorUid}`));
	const cssAnchorSupported = $derived(supportsCssAnchorPositioning());

	function place(node: HTMLElement) {
		const trigger = getRoot?.()?.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]');
		if (!trigger) return;
		if (cssAnchorSupported) {
			trigger.style.setProperty("anchor-name", dropdownAnchorToken);
			node.style.setProperty("position-anchor", dropdownAnchorToken);
			const fallbacks = resolvePositionTryFallbacks(align === "end" ? "br" : align === "start" ? "bl" : "bottom", true);
			if (fallbacks) node.style.setProperty("position-try-fallbacks", fallbacks);
		}
		const rect = trigger.getBoundingClientRect();
		const gutter = 8;
		const width = node.offsetWidth;
		const height = node.offsetHeight;
		const maxLeft = Math.max(gutter, window.innerWidth - width - gutter);
		const rtl = isRtlDirection(trigger, config.direction);
		let left = align === "center"
			? rect.left + (rect.width - width) / 2
			: (align === "end") !== rtl
				? rect.right - width
				: rect.left;
		left = Math.min(Math.max(left, gutter), maxLeft);
		const spaceBelow = window.innerHeight - rect.bottom;
		const spaceAbove = rect.top;
		const top = spaceBelow < height + gutter && spaceAbove > spaceBelow
			? Math.max(gutter, rect.top - height - 4)
			: Math.min(rect.bottom + 4, Math.max(gutter, window.innerHeight - height - gutter));
		node.style.position = "fixed";
		node.style.left = `${Math.round(left)}px`;
		node.style.top = `${Math.round(top)}px`;
		node.style.right = "auto";
		node.style.bottom = "auto";
		node.style.transform = "none";
		node.style.margin = "0";
		const fallbackZ = parentZIndex !== undefined
			? parentZIndex + 30
			: configProvided && Number.isFinite(config.zIndex)
				? config.zIndex + 30
				: 1050;
		node.style.zIndex = `var(--svadmin-z-index-popup, ${fallbackZ})`;
		if (resolvedMaxHeight) {
			node.style.maxHeight = resolvedMaxHeight;
			node.style.overflowY = "auto";
		} else {
			node.style.overflow = "visible";
		}
	}

	function positionLayer(node: HTMLElement, enabled: boolean) {
		if (contentBridge) contentBridge.node = node;
		if (!enabled || typeof document === "undefined") {
			return {
				destroy() {
					if (contentBridge?.node === node) contentBridge.node = null;
				},
			};
		}
		const update = () => place(node);
		update();
		const frame = requestAnimationFrame(update);
		const onMove = () => update();
		window.addEventListener("scroll", onMove, true);
		window.addEventListener("resize", onMove);
		return {
			destroy() {
				cancelAnimationFrame(frame);
				window.removeEventListener("scroll", onMove, true);
				window.removeEventListener("resize", onMove);
				if (contentBridge?.node === node) contentBridge.node = null;
			},
		};
	}

	const triggerNode = $derived(
		getRoot?.()?.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]') ?? getRoot?.() ?? null,
	);
</script>

{#snippet menuContent()}
	<div
		bind:this={ref}
		use:positionLayer={portal}
		role="menu"
		tabindex="-1"
		data-slot="dropdown-menu-content"
		data-css-anchor-active={cssAnchorSupported ? "true" : undefined}
		data-motion={configProvided && config.motion === false ? "reduced" : undefined}
		class={cn("bg-[var(--svadmin-dropdown-bg,var(--popover))] border-[var(--svadmin-dropdown-border-color,var(--svadmin-fill-3,var(--border)))] rounded-[var(--svadmin-dropdown-radius,var(--radius))] shadow-[var(--svadmin-dropdown-shadow,var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay)))] svadmin-dropdown-content [.layout-clean-flat[data-theme=default]_&]:rounded-[2px] [.layout-clean-flat[data-theme=default]_&]:border-border [.layout-clean-flat[data-theme=default]_&]:bg-popover [.layout-clean-flat[data-theme=default]_&]:shadow-[var(--svadmin-shadow-popup)] absolute z-50 mt-1 animate-sv-overlay-enter-fast forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] motion-reduce:animate-none starting:[&:popover-open]:opacity-0 starting:[&:popover-open]:-translate-y-1 min-w-32 overflow-hidden rounded-[var(--radius)] border border-[var(--svadmin-fill-3,var(--border))] bg-popover py-1 text-popover-foreground shadow-[var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay))]", align === "start" ? "svadmin-dropdown-align-start start-0" : align === "end" ? "svadmin-dropdown-align-end end-0" : `svadmin-dropdown-align-${align}`, rootAnatomy?.classes.content, localAnatomy.classes.content, className)}
		style={joinInlineStyles(resolvedMaxHeight ? `max-height:${resolvedMaxHeight};overflow-y:auto` : undefined, typeof styleProp === "string" ? styleProp : undefined, rootAnatomy?.styles.content, localAnatomy.styles.content)}
		{...restProps}
		onkeydown={handleMenuKeydown}
		onmouseenter={handleMouseEnter}
		onmouseleave={handleMouseLeave}
	>
		{@render children?.()}
	</div>
{/snippet}

{#if isOpen}
	{#if portal}
		<PopupPortal kind="dropdown-menu" anchor={triggerNode}>
			{@render menuContent()}
		</PopupPortal>
	{:else}
		{@render menuContent()}
	{/if}
{/if}
