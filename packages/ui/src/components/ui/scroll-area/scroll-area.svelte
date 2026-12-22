<script lang="ts">
	import { onDestroy, onMount, type Snippet } from "svelte";
	import { useTranslation } from "@svadmin/core/i18n";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { cn } from "../../../utils.js";
	import { hasComponentConfig, useComponentConfig } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";

	export type ScrollAreaType = "hover" | "always" | "scroll" | "auto";
	export type ScrollAreaOrientation = "vertical" | "horizontal" | "both";

	export interface ScrollSize {
		scrollWidth: number;
		scrollHeight: number;
		clientWidth: number;
		clientHeight: number;
		scrollLeft: number;
		scrollTop: number;
	}

	interface Props {
		ref?: HTMLDivElement | null;
		viewportRef?: HTMLDivElement | null;
		class?: string;
		viewportClass?: string;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"ScrollArea">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"ScrollArea">> | undefined;
		style?: string;
		orientation?: ScrollAreaOrientation;
		type?: ScrollAreaType;
		dir?: "ltr" | "rtl";
		minThumbSize?: number;
		hideDelay?: number;
		onscroll?: (event: Event) => void;
		children: Snippet;
		[key: string]: unknown;
	}

	let {
		ref = $bindable<HTMLDivElement | null>(null),
		viewportRef = $bindable<HTMLDivElement | null>(null),
		class: className,
		viewportClass,
		classNames,
		styles,
		style,
		orientation = "vertical",
		type = "hover",
		dir,
		minThumbSize = 20,
		hideDelay = 900,
		onscroll,
		children,
		...restProps
	}: Props = $props();

	let clientWidth = $state(0);
	let clientHeight = $state(0);
	let scrollWidth = $state(0);
	let scrollHeight = $state(0);
	let scrollLeft = $state(0);
	let scrollTop = $state(0);
	let isHovered = $state(false);
	let isScrolling = $state(false);
	let draggingAxis = $state<"x" | "y" | null>(null);
	let resolvedRtl = $state(false);

	let dragStartClientPos = 0;
	let dragStartScrollPos = 0;
	let scrollHideTimer: ReturnType<typeof setTimeout> | undefined;

	const i18n = useTranslation();
	const config = useComponentConfig();
	const configActive = hasComponentConfig();
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? config.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const slotMap = $derived(
		resolveSemanticAnatomy({
			component: "ScrollArea",
			props: { orientation, type, dir },
			baseStyles: { root: typeof style === "string" ? style : undefined },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);
	const verticalScrollbarLabel = $derived(
		componentText(i18n, effectiveLocale, "scrollArea.vertical", config.localeMessages),
	);
	const horizontalScrollbarLabel = $derived(
		componentText(i18n, effectiveLocale, "scrollArea.horizontal", config.localeMessages),
	);

	const scrollAreaUid = $props.id();
	const viewportId = `${scrollAreaUid}-viewport`;
	const isRtl = $derived(dir ? dir === "rtl" : resolvedRtl);

	const allowVertical = $derived(orientation === "vertical" || orientation === "both");
	const allowHorizontal = $derived(orientation === "horizontal" || orientation === "both");

	const hasVerticalOverflow = $derived(allowVertical && scrollHeight > clientHeight + 1);
	const hasHorizontalOverflow = $derived(allowHorizontal && scrollWidth > clientWidth + 1);
	const maxScrollTop = $derived(Math.max(0, scrollHeight - clientHeight));
	const maxScrollLeft = $derived(Math.max(0, scrollWidth - clientWidth));

	const vThumbSize = $derived.by(() => {
		if (!hasVerticalOverflow || scrollHeight <= 0) return 0;
		const ratio = clientHeight / scrollHeight;
		return Math.max(minThumbSize, Math.min(clientHeight, Math.round(clientHeight * ratio)));
	});

	const vThumbOffset = $derived.by(() => {
		const maxScroll = Math.max(1, scrollHeight - clientHeight);
		const maxTrack = Math.max(0, clientHeight - vThumbSize);
		return Math.min(maxTrack, Math.max(0, (scrollTop / maxScroll) * maxTrack));
	});

	const hThumbSize = $derived.by(() => {
		if (!hasHorizontalOverflow || scrollWidth <= 0) return 0;
		const ratio = clientWidth / scrollWidth;
		return Math.max(minThumbSize, Math.min(clientWidth, Math.round(clientWidth * ratio)));
	});

	const hThumbOffset = $derived.by(() => {
		const maxScroll = Math.max(1, scrollWidth - clientWidth);
		const maxTrack = Math.max(0, clientWidth - hThumbSize);
		const normalizedScroll = Math.abs(scrollLeft);
		return Math.min(maxTrack, Math.max(0, (normalizedScroll / maxScroll) * maxTrack));
	});

	const showScrollbars = $derived.by(() => {
		if (draggingAxis !== null) return true;
		switch (type) {
			case "always":
			case "auto":
				return true;
			case "scroll":
				return isScrolling;
			case "hover":
			default:
				return isHovered || isScrolling;
		}
	});

	function updateMetrics(): void {
		if (!viewportRef) return;
		clientWidth = viewportRef.clientWidth;
		clientHeight = viewportRef.clientHeight;
		scrollWidth = viewportRef.scrollWidth;
		scrollHeight = viewportRef.scrollHeight;
		scrollLeft = viewportRef.scrollLeft;
		scrollTop = viewportRef.scrollTop;
		if (!dir && typeof getComputedStyle !== "undefined") {
			resolvedRtl = getComputedStyle(viewportRef).direction === "rtl";
		}
	}

	export function getScrollSize(): ScrollSize {
		updateMetrics();
		return { scrollWidth, scrollHeight, clientWidth, clientHeight, scrollLeft, scrollTop };
	}

	type ScrollAreaToOptions = {
		left?: number;
		top?: number;
		behavior?: 'auto' | 'instant' | 'smooth';
	};

	export function scrollTo(optionsOrX: ScrollAreaToOptions | number, y?: number): void {
		if (!viewportRef) return;
		if (typeof optionsOrX === "number") {
			const nextLeft = optionsOrX;
			const nextTop = y ?? viewportRef.scrollTop;
			if (typeof viewportRef.scrollTo === "function") {
				viewportRef.scrollTo({ left: nextLeft, top: nextTop });
			}
			viewportRef.scrollLeft = nextLeft;
			viewportRef.scrollTop = nextTop;
		} else {
			if (typeof viewportRef.scrollTo === "function") {
				viewportRef.scrollTo(optionsOrX);
			}
			if (optionsOrX.left !== undefined) viewportRef.scrollLeft = optionsOrX.left;
			if (optionsOrX.top !== undefined) viewportRef.scrollTop = optionsOrX.top;
		}
		updateMetrics();
	}

	function handleScroll(event: Event): void {
		updateMetrics();
		isScrolling = true;
		if (scrollHideTimer) clearTimeout(scrollHideTimer);
		scrollHideTimer = setTimeout(() => {
			isScrolling = false;
		}, hideDelay);
		onscroll?.(event);
	}

	function handleTrackPointerDown(axis: "x" | "y", event: PointerEvent): void {
		if (!viewportRef || event.button !== 0) return;
		const track = event.currentTarget as HTMLElement;
		const target = event.target as HTMLElement;
		if (target.closest("[data-scrollbar-thumb]")) {
			handleThumbPointerDown(axis, event);
			return;
		}
		const rect = track.getBoundingClientRect();
		if (axis === "y") {
			const clickOffset = event.clientY - rect.top;
			const maxScroll = Math.max(0, viewportRef.scrollHeight - viewportRef.clientHeight);
			const ratio = rect.height > 0 ? Math.min(1, Math.max(0, (clickOffset - vThumbSize / 2) / Math.max(1, rect.height - vThumbSize))) : 0;
			scrollTo({ top: ratio * maxScroll });
		} else {
			const clickOffset = isRtl ? rect.right - event.clientX : event.clientX - rect.left;
			const maxScroll = Math.max(0, viewportRef.scrollWidth - viewportRef.clientWidth);
			const ratio = rect.width > 0 ? Math.min(1, Math.max(0, (clickOffset - hThumbSize / 2) / Math.max(1, rect.width - hThumbSize))) : 0;
			scrollTo({ left: isRtl ? -(ratio * maxScroll) : ratio * maxScroll });
		}
	}

	function handleThumbPointerDown(axis: "x" | "y", event: PointerEvent): void {
		if (!viewportRef || event.button !== 0) return;
		event.preventDefault();
		event.stopPropagation();
		draggingAxis = axis;
		dragStartClientPos = axis === "y" ? event.clientY : event.clientX;
		dragStartScrollPos = axis === "y" ? viewportRef.scrollTop : viewportRef.scrollLeft;
		window.addEventListener("pointermove", handleWindowPointerMove);
		window.addEventListener("pointerup", handleWindowPointerUp);
	}

	function handleWindowPointerMove(event: PointerEvent): void {
		if (!viewportRef || !draggingAxis) return;
		if (draggingAxis === "y") {
			const deltaPx = event.clientY - dragStartClientPos;
			const maxTrack = Math.max(1, clientHeight - vThumbSize);
			const maxScroll = Math.max(0, scrollHeight - clientHeight);
			const nextTop = Math.min(maxScroll, Math.max(0, dragStartScrollPos + (deltaPx / maxTrack) * maxScroll));
			scrollTo({ top: nextTop });
		} else {
			const rawDeltaPx = event.clientX - dragStartClientPos;
			const deltaPx = isRtl ? -rawDeltaPx : rawDeltaPx;
			const maxTrack = Math.max(1, clientWidth - hThumbSize);
			const maxScroll = Math.max(0, scrollWidth - clientWidth);
			if (isRtl) {
				const absStart = Math.abs(dragStartScrollPos);
				const nextAbs = Math.min(maxScroll, Math.max(0, absStart + (deltaPx / maxTrack) * maxScroll));
				scrollTo({ left: -nextAbs });
			} else {
				const nextLeft = Math.min(maxScroll, Math.max(0, dragStartScrollPos + (deltaPx / maxTrack) * maxScroll));
				scrollTo({ left: nextLeft });
			}
		}
	}

	function handleWindowPointerUp(): void {
		draggingAxis = null;
		if (typeof window !== "undefined") {
			window.removeEventListener("pointermove", handleWindowPointerMove);
			window.removeEventListener("pointerup", handleWindowPointerUp);
		}
	}

	function handleScrollbarKeydown(axis: "x" | "y", event: KeyboardEvent): void {
		if (!viewportRef) return;
		const step = 40;
		const pageStep = axis === "y" ? Math.max(step, clientHeight * 0.8) : Math.max(step, clientWidth * 0.8);
		if (axis === "y") {
			let nextTop: number | null = null;
			if (event.key === "ArrowDown") nextTop = Math.min(maxScrollTop, viewportRef.scrollTop + step);
			else if (event.key === "ArrowUp") nextTop = Math.max(0, viewportRef.scrollTop - step);
			else if (event.key === "PageDown") nextTop = Math.min(maxScrollTop, viewportRef.scrollTop + pageStep);
			else if (event.key === "PageUp") nextTop = Math.max(0, viewportRef.scrollTop - pageStep);
			else if (event.key === "Home") nextTop = 0;
			else if (event.key === "End") nextTop = maxScrollTop;
			if (nextTop !== null) {
				event.preventDefault();
				scrollTo({ top: nextTop });
			}
			return;
		}
		const dirFactor = isRtl ? -1 : 1;
		const currentAbs = Math.abs(viewportRef.scrollLeft);
		let nextAbs: number | null = null;
		if (event.key === "ArrowRight") nextAbs = Math.min(maxScrollLeft, Math.max(0, currentAbs + step * dirFactor));
		else if (event.key === "ArrowLeft") nextAbs = Math.min(maxScrollLeft, Math.max(0, currentAbs - step * dirFactor));
		else if (event.key === "PageDown") nextAbs = Math.min(maxScrollLeft, currentAbs + pageStep);
		else if (event.key === "PageUp") nextAbs = Math.max(0, currentAbs - pageStep);
		else if (event.key === "Home") nextAbs = 0;
		else if (event.key === "End") nextAbs = maxScrollLeft;
		if (nextAbs !== null) {
			event.preventDefault();
			scrollTo({ left: isRtl ? -nextAbs : nextAbs });
		}
	}

	onMount(() => {
		updateMetrics();
		if (typeof ResizeObserver === "undefined" || !viewportRef) return;
		const ro = new ResizeObserver(() => updateMetrics());
		ro.observe(viewportRef);
		if (viewportRef.firstElementChild) {
			ro.observe(viewportRef.firstElementChild);
		}
		return () => ro.disconnect();
	});

	onDestroy(() => {
		if (scrollHideTimer) clearTimeout(scrollHideTimer);
		handleWindowPointerUp();
	});
</script>

<div
	bind:this={ref}
	data-slot="scroll-area"
	data-svadmin-component="ScrollArea"
	data-orientation={orientation}
	data-type={type}
	data-dir={isRtl ? "rtl" : "ltr"}
	dir={dir}
	class={cn("svadmin-scroll-area", slotMap.classes.root, className)}
	style={slotMap.styles.root}
	onpointerenter={() => { isHovered = true; updateMetrics(); }}
	onpointerleave={() => { isHovered = false; }}
	{...restProps}
>
	<div
		id={viewportId}
		bind:this={viewportRef}
		data-slot="scroll-area-viewport"
		class={cn(
			"svadmin-scroll-area-viewport svadmin-scroll-area-custom-viewport",
			orientation === "horizontal"
				? "svadmin-scroll-area-horizontal"
				: orientation === "both"
					? "svadmin-scroll-area-both"
					: "svadmin-scroll-area-vertical",
			slotMap.classes.viewport,
			viewportClass,
		)}
		style={slotMap.styles.viewport}
		onscroll={handleScroll}
	>
		{@render children()}
	</div>

	{#if hasVerticalOverflow}
		<div
			data-slot="scroll-area-scrollbar"
			data-scrollbar="vertical"
			data-visible={showScrollbars ? "true" : "false"}
			role="scrollbar"
			tabindex={0}
			aria-label={verticalScrollbarLabel}
			aria-controls={viewportId}
			aria-orientation="vertical"
			aria-valuemin={0}
			aria-valuemax={maxScrollTop}
			aria-valuenow={Math.round(scrollTop)}
			class={cn("svadmin-scroll-area-bar svadmin-scroll-area-bar--vertical", slotMap.classes.scrollbar)}
			style={slotMap.styles.scrollbar}
			onpointerdown={(e) => handleTrackPointerDown("y", e)}
			onkeydown={(e) => handleScrollbarKeydown("y", e)}
		>
			<div
				data-slot="scroll-area-thumb"
				data-scrollbar-thumb="vertical"
				data-dragging={draggingAxis === "y" ? "true" : undefined}
				class={cn("svadmin-scroll-area-thumb", slotMap.classes.thumb)}
				style={slotMap.styles.thumb}
				style:height={`${vThumbSize}px`}
				style:transform={`translateY(${vThumbOffset}px)`}
			></div>
		</div>
	{/if}

	{#if hasHorizontalOverflow}
		<div
			data-slot="scroll-area-scrollbar"
			data-scrollbar="horizontal"
			data-visible={showScrollbars ? "true" : "false"}
			role="scrollbar"
			tabindex={0}
			aria-label={horizontalScrollbarLabel}
			aria-controls={viewportId}
			aria-orientation="horizontal"
			aria-valuemin={0}
			aria-valuemax={maxScrollLeft}
			aria-valuenow={Math.round(Math.abs(scrollLeft))}
			class={cn("svadmin-scroll-area-bar svadmin-scroll-area-bar--horizontal", slotMap.classes.scrollbar)}
			style={slotMap.styles.scrollbar}
			onpointerdown={(e) => handleTrackPointerDown("x", e)}
			onkeydown={(e) => handleScrollbarKeydown("x", e)}
		>
			<div
				data-slot="scroll-area-thumb"
				data-scrollbar-thumb="horizontal"
				data-dragging={draggingAxis === "x" ? "true" : undefined}
				class={cn("svadmin-scroll-area-thumb", slotMap.classes.thumb)}
				style={slotMap.styles.thumb}
				style:width={`${hThumbSize}px`}
				style:inset-inline-start={`${hThumbOffset}px`}
			></div>
		</div>
	{/if}
</div>

<style>
	.svadmin-scroll-area {
		position: relative;
		overflow: hidden;
	}

	.svadmin-scroll-area-custom-viewport {
		width: 100%;
		height: 100%;
		max-height: inherit;
		scrollbar-width: none;
	}

	.svadmin-scroll-area-custom-viewport::-webkit-scrollbar {
		display: none;
	}

	.svadmin-scroll-area-both {
		overflow: auto;
	}

	.svadmin-scroll-area-bar {
		position: absolute;
		z-index: 10;
		user-select: none;
		touch-action: none;
		opacity: 0;
		transition: opacity var(--svadmin-motion-fast, 120ms) var(--svadmin-motion-easing, ease);
	}

	.svadmin-scroll-area-bar[data-visible="true"] {
		opacity: 1;
	}

	.svadmin-scroll-area-bar--vertical {
		inset-block: 2px;
		inset-inline-end: 2px;
		width: 0.5rem;
	}

	.svadmin-scroll-area-bar--horizontal {
		inset-inline: 2px;
		inset-block-end: 2px;
		height: 0.5rem;
	}

	.svadmin-scroll-area-thumb {
		position: absolute;
		border-radius: 999px;
		background: color-mix(in srgb, var(--muted-foreground) 40%, transparent);
		cursor: pointer;
		transition: background-color var(--svadmin-motion-fast, 120ms) var(--svadmin-motion-easing, ease);
	}

	.svadmin-scroll-area-bar--vertical .svadmin-scroll-area-thumb {
		inset-inline: 1px;
		top: 0;
	}

	.svadmin-scroll-area-bar--horizontal .svadmin-scroll-area-thumb {
		inset-block: 1px;
	}

	.svadmin-scroll-area-thumb:hover,
	.svadmin-scroll-area-thumb[data-dragging="true"] {
		background: color-mix(in srgb, var(--muted-foreground) 65%, transparent);
	}
</style>
