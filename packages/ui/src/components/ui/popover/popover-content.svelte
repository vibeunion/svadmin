<script lang="ts">
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { getContext, type ComponentProps } from "svelte";
	import { cn, type WithoutChildrenOrChild } from "../../../utils.js";
	import { hasComponentConfig, isRtlDirection, useComponentConfig } from "../../component-config.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import {
		resolvePositionTryFallbacks,
		sanitizeCssAnchorToken,
		supportsCssAnchorPositioning,
	} from "../../../anchor-positioning.js";
	import {
		observeDualOverlayGeometry,
		type OverlayPlacementAlign,
		type OverlayPlacementSide,
	} from "../../../overlay-geometry.js";
	import { useParentOverlayZIndex } from "../../../z-index-context.js";
	import PopupPortal from "../popup-portal.svelte";
	import {
		POPOVER_TRIGGER_CONTEXT_KEY,
		type PopoverTriggerContextValue,
	} from "./popover-context.js";
	import { buildWatermarkOverlayStyle, getWatermarkContext } from "../../watermark-context.js";

	let {
		ref = $bindable(null),
		class: className,
		style: styleProp,
		classNames,
		styles: slotStyles,
		align = "center",
		side = "bottom",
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
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Popover">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Popover">> | undefined;
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof PopupPortal>> | undefined;
	} = $props();

	const hasConfig = hasComponentConfig();
	const config = useComponentConfig();
	const parentZIndex = useParentOverlayZIndex();
	const triggerCtx = getContext<PopoverTriggerContextValue | undefined>(POPOVER_TRIGGER_CONTEXT_KEY);
	const rootAnatomy = $derived(triggerCtx?.getAnatomy?.());
	const localAnatomy = $derived(
		resolveSemanticAnatomy({
			component: "Popover",
			props: { align, side, sideOffset, showArrow },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);
	const watermarkGetter = getWatermarkContext();
	const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));
	const customAnchor = $derived(restProps.customAnchor);
	const anchor = $derived(typeof HTMLElement !== 'undefined' && customAnchor instanceof HTMLElement ? customAnchor : null);
	const popUid = $props.id();
	const cssAnchorSupported = $derived(supportsCssAnchorPositioning());
	const popAnchorToken = $derived(sanitizeCssAnchorToken(`popover-${popUid}`));
	const cssAnchorPopupStyle = $derived(
		cssAnchorSupported && anchor
			? `position-anchor:${popAnchorToken};position-try-fallbacks:${resolvePositionTryFallbacks(side, true) ?? 'flip-block'}`
			: undefined,
	);

	let dualResolvedSide = $state<OverlayPlacementSide>('bottom');
	let dualAvailableMaxHeight = $state<number | undefined>(undefined);
	let dualReferenceHidden = $state(false);

	$effect(() => {
		if (cssAnchorSupported && anchor) {
			anchor.style.setProperty('anchor-name', popAnchorToken);
		}
	});

	$effect(() => {
		const popupEl = ref;
		const anchorEl =
			anchor ??
			(typeof document !== 'undefined'
				? document.querySelector<HTMLElement>('[data-slot="popover-trigger"][data-state="open"], [aria-expanded="true"][aria-haspopup="listbox"], [aria-expanded="true"][aria-haspopup="dialog"]')
				: null);
		if (!popupEl || !anchorEl || typeof window === 'undefined') return;
		const normalizedSide: OverlayPlacementSide =
			side === 'top' || side === 'left' || side === 'right' ? side : 'bottom';
		const normalizedAlign: OverlayPlacementAlign =
			align === 'start' || align === 'end' ? align : 'center';
		const handle = observeDualOverlayGeometry({
			getAnchor: () => anchorEl,
			getPopup: () => popupEl,
			side: normalizedSide,
			align: normalizedAlign,
			sideOffset,
			onUpdate: (placement) => {
				dualResolvedSide = placement.resolvedSide;
				dualAvailableMaxHeight = placement.availableMaxHeight;
				dualReferenceHidden = placement.referenceHidden;
			},
		});
		return () => handle.destroy();
	});

	$effect(() => {
		triggerCtx?.setContentNode(ref);
		return () => {
			triggerCtx?.setContentNode(null);
		};
	});

	const resolvedZIndexStyle = $derived(
		zIndex !== undefined
			? `z-index:${zIndex}`
			: parentZIndex !== undefined
				? `z-index:var(--svadmin-z-index-popup, ${parentZIndex + 30})`
				: `z-index:var(--svadmin-z-index-popup, 1050)`,
	);
	const dualMaxHeightVar = $derived(
		dualAvailableMaxHeight !== undefined ? `--svadmin-overlay-max-height:${dualAvailableMaxHeight}px` : undefined,
	);
	const resolvedDir = $derived.by<"ltr" | "rtl">(() => {
		const explicitDir = restProps.dir;
		if (explicitDir === "rtl" || explicitDir === "ltr") return explicitDir;
		const scopeDir = ref?.closest?.(".svadmin-popup-scope")?.getAttribute("dir");
		if (scopeDir === "rtl" || scopeDir === "ltr") return scopeDir;
		return isRtlDirection(anchor, hasConfig ? config.direction : undefined) ? "rtl" : "ltr";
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

<PopupPortal kind="popover" {anchor} {...(zIndex !== undefined ? { zIndex } : {})} {...portalProps}>
	{#if child}
		<PopoverPrimitive.Content
			bind:ref
			{align}
			{side}
			{sideOffset}
			dir={resolvedDir}
			data-dual-overlay-side={dualResolvedSide}
			data-reference-hidden={dualReferenceHidden ? "true" : undefined}
			data-css-anchor-active={cssAnchorSupported && anchor ? "true" : undefined}
			data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
			style={joinInlineStyles(resolvedZIndexStyle, dualMaxHeightVar, cssAnchorPopupStyle, typeof styleProp === "string" ? styleProp : undefined, rootAnatomy?.styles.content, localAnatomy.styles.content)}
			class={cn("bg-[var(--svadmin-popover-bg,var(--popover))] border-[var(--svadmin-popover-border-color,var(--border))] rounded-[var(--svadmin-popover-radius,var(--radius))] shadow-[var(--svadmin-popover-shadow,var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay)))] svadmin-popover-content [.layout-clean-flat[data-theme=default]_&]:rounded-[2px] [.layout-clean-flat[data-theme=default]_&]:border-border [.layout-clean-flat[data-theme=default]_&]:bg-popover [.layout-clean-flat[data-theme=default]_&]:shadow-[var(--svadmin-shadow-popup)] relative z-[calc(var(--svadmin-z-index-popup,1001)+50)] animate-sv-overlay-enter-fast forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] motion-reduce:animate-none starting:[&:popover-open]:opacity-0 starting:[&:popover-open]:-translate-y-1 w-72 rounded-[var(--radius)] border border-border bg-popover px-4 py-3 text-popover-foreground shadow-[var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay))] outline-none data-[state=closed]:scale-95 data-[state=closed]:opacity-0", rootAnatomy?.classes.content, localAnatomy.classes.content, className)}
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
			{side}
			{sideOffset}
			dir={resolvedDir}
			data-dual-overlay-side={dualResolvedSide}
			data-reference-hidden={dualReferenceHidden ? "true" : undefined}
			data-css-anchor-active={cssAnchorSupported && anchor ? "true" : undefined}
			data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
			style={joinInlineStyles(resolvedZIndexStyle, dualMaxHeightVar, cssAnchorPopupStyle, typeof styleProp === "string" ? styleProp : undefined, rootAnatomy?.styles.content, localAnatomy.styles.content)}
			class={cn("bg-[var(--svadmin-popover-bg,var(--popover))] border-[var(--svadmin-popover-border-color,var(--border))] rounded-[var(--svadmin-popover-radius,var(--radius))] shadow-[var(--svadmin-popover-shadow,var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay)))] svadmin-popover-content [.layout-clean-flat[data-theme=default]_&]:rounded-[2px] [.layout-clean-flat[data-theme=default]_&]:border-border [.layout-clean-flat[data-theme=default]_&]:bg-popover [.layout-clean-flat[data-theme=default]_&]:shadow-[var(--svadmin-shadow-popup)] relative z-[calc(var(--svadmin-z-index-popup,1001)+50)] w-72 rounded-[var(--radius)] border border-border bg-popover px-4 py-3 text-popover-foreground shadow-[var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay))] outline-none data-[state=closed]:scale-95 data-[state=closed]:opacity-0", rootAnatomy?.classes.content, localAnatomy.classes.content, className)}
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
				<PopoverPrimitive.Arrow class={cn("fill-popover text-border", rootAnatomy?.classes.arrow, localAnatomy.classes.arrow)} style={joinInlineStyles(rootAnatomy?.styles.arrow, localAnatomy.styles.arrow)} />
			{/if}
		</PopoverPrimitive.Content>
	{/if}
</PopupPortal>
