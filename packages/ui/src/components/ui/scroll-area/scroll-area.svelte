<script lang="ts">
	import { onDestroy, onMount, type Snippet } from "svelte";
	import { cn } from "../../../utils.js";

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

	const isRtl = $derived(dir ? dir === "rtl" : resolvedRtl);

	const allowVertical = $derived(orientation === "vertical" || orientation === "both");
	const allowHorizontal = $derived(orientation === "horizontal" || orientation === "both");

	const hasVerticalOverflow = $derived(allowVertical && scrollHeight > clientHeight + 1);
	const hasHorizontalOverflow = $derived(allowHorizontal && scrollWidth > clientWidth + 1);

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
		if (target.closest("[data-scrollbar-thumb]")) return;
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
	class={cn("svadmin-scroll-area", className)}
	onpointerenter={() => { isHovered = true; updateMetrics(); }}
	onpointerleave={() => { isHovered = false; }}
	{...restProps}
>
	<div
		bind:this={viewportRef}
		data-slot="scroll-area-viewport"
		class={cn(
			"svadmin-scroll-area-viewport svadmin-scroll-area-custom-viewport",
			orientation === "horizontal"
				? "svadmin-scroll-area-horizontal"
				: orientation === "both"
					? "svadmin-scroll-area-both"
					: "svadmin-scroll-area-vertical",
			viewportClass,
		)}
		onscroll={handleScroll}
	>
		{@render children()}
	</div>

	{#if hasVerticalOverflow}
		<div
			data-slot="scroll-area-scrollbar"
			data-scrollbar="vertical"
			data-visible={showScrollbars ? "true" : "false"}
			aria-hidden="true"
			class="svadmin-scroll-area-bar svadmin-scroll-area-bar--vertical"
			onpointerdown={(e) => handleTrackPointerDown("y", e)}
		>
			<div
				data-slot="scroll-area-thumb"
				data-scrollbar-thumb="vertical"
				data-dragging={draggingAxis === "y" ? "true" : undefined}
				class="svadmin-scroll-area-thumb"
				style:height={`${vThumbSize}px`}
				style:transform={`translateY(${vThumbOffset}px)`}
				onpointerdown={(e) => handleThumbPointerDown("y", e)}
			></div>
		</div>
	{/if}

	{#if hasHorizontalOverflow}
		<div
			data-slot="scroll-area-scrollbar"
			data-scrollbar="horizontal"
			data-visible={showScrollbars ? "true" : "false"}
			aria-hidden="true"
			class="svadmin-scroll-area-bar svadmin-scroll-area-bar--horizontal"
			onpointerdown={(e) => handleTrackPointerDown("x", e)}
		>
			<div
				data-slot="scroll-area-thumb"
				data-scrollbar-thumb="horizontal"
				data-dragging={draggingAxis === "x" ? "true" : undefined}
				class="svadmin-scroll-area-thumb"
				style:width={`${hThumbSize}px`}
				style:inset-inline-start={`${hThumbOffset}px`}
				onpointerdown={(e) => handleThumbPointerDown("x", e)}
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
