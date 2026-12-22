<script lang="ts" module>
	interface SheetStackEntry {
		panel: HTMLElement;
		side: "left" | "right" | "top" | "bottom";
	}
	const openSheets: SheetStackEntry[] = [];
	let sheetStackListeners: Array<() => void> = [];

	function notifySheetStack() {
		queueMicrotask(() => {
			for (const listener of sheetStackListeners) listener();
		});
	}

	function subscribeSheetStack(listener: () => void) {
		sheetStackListeners.push(listener);
		return () => {
			sheetStackListeners = sheetStackListeners.filter((item) => item !== listener);
		};
	}

	function registerSheet(panel: HTMLElement, side: "left" | "right" | "top" | "bottom") {
		openSheets.push({ panel, side });
		notifySheetStack();
	}

	function unregisterSheet(panel: HTMLElement) {
		const index = openSheets.findIndex((entry) => entry.panel === panel);
		if (index >= 0) {
			openSheets.splice(index, 1);
			notifySheetStack();
		}
	}

	function isTopmostSheet(panel: HTMLElement) {
		return openSheets.at(-1)?.panel === panel;
	}

	function countSameSideAbove(panel: HTMLElement, side: "left" | "right" | "top" | "bottom"): number {
		const idx = openSheets.findIndex((entry) => entry.panel === panel);
		if (idx < 0) return 0;
		let count = 0;
		for (let i = idx + 1; i < openSheets.length; i += 1) {
			if (openSheets[i]?.side === side) count += 1;
		}
		return count;
	}

	function sheetDepthAt(panel: HTMLElement): number {
		const idx = openSheets.findIndex((entry) => entry.panel === panel);
		return idx < 0 ? 0 : idx;
	}
</script>

<script lang="ts">
/* eslint-disable svelte/no-unused-svelte-ignore */
	import { setContext, tick } from "svelte";
	import PopupPortal from "../popup-portal.svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { sheetRecipe } from "../../../recipes.js";
	import { useTranslation } from "@svadmin/core/i18n";
	import { hasComponentConfig, useComponentConfig } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";
	import { provideSheetContext } from "./sheet-context.js";
	import type { HTMLAttributes } from "svelte/elements";
	import { buildWatermarkOverlayStyle, getWatermarkContext } from "../../watermark-context.js";
	import { createDragSafeBackdropGuard } from "../../../backdrop-dismiss-guard.js";
	import {
		acquireBodyScrollLock,
		consumeSuppressedLowerEscape,
		isTopmostOverlayLayer,
		pushOverlayEscapeLayer,
	} from "../../scroll-lock.js";

	const i18n = useTranslation();
	const config = useComponentConfig();
	const configActive = hasComponentConfig();
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? config.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const watermarkGetter = getWatermarkContext();
	const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));
	const drawerDefaults = $derived((config.componentDefaults?.Drawer ?? {}) as Record<string, unknown>);

	const focusableSelector = [
		'a[href]',
		'button',
		'input',
		'select',
		'textarea',
		'[tabindex]:not([tabindex="-1"])',
		'[contenteditable]:not([contenteditable="false"])',
	].join(",");

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		open?: boolean | undefined;
		side?: "left" | "right" | "top" | "bottom" | undefined;
		resizable?: boolean | undefined;
		minSize?: number | undefined;
		maxSize?: number | undefined;
		storageKey?: string | undefined;
		width?: number | string | undefined;
		height?: number | string | undefined;
		mask?: boolean | undefined;
		closable?: boolean | undefined;
		escToClose?: boolean | undefined;
		closedBy?: "any" | "closerequest" | "none" | undefined;
		unmountOnExit?: boolean | undefined;
		destroyOnClose?: boolean | undefined;
		loading?: boolean | undefined;
		push?: boolean | { distance?: number; scaleStep?: number } | undefined;
		focusLock?: boolean | undefined;
		zIndex?: number | undefined;
		getContainer?: HTMLElement | string | (() => HTMLElement | string | null | undefined) | undefined;
		onClose?: (() => void) | undefined;
		onCloseRequest?: ((close: () => void) => void) | undefined;
		closeLabel?: string | undefined;
		closeOnOverlayClick?: boolean | undefined;
		maskClosable?: boolean | undefined;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Drawer">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Drawer">> | undefined;
	};
	let {
		ref = $bindable(null),
		open = $bindable(false),
		side,
		resizable,
		minSize = 240,
		maxSize = 960,
		storageKey,
		width,
		height,
		mask,
		closable,
		escToClose,
		closedBy,
		unmountOnExit,
		destroyOnClose,
		classNames,
		styles: slotStyles,
		loading = false,
		push,
		focusLock,
		zIndex,
		getContainer,
		onClose,
		onCloseRequest,
		closeLabel,
		closeOnOverlayClick,
		maskClosable,
		class: className,
		style: styleProp,
		tabindex = -1,
		children,
		...restProps
	}: Props = $props();

	let contentMaskClosable = $state<boolean | undefined>(undefined);
	let contentZIndex = $state<number | undefined>(undefined);
	provideSheetContext({
		setMaskClosable: (next) => {
			contentMaskClosable = next;
		},
	});
	setContext(Symbol.for("svadmin-sheet-zindex"), (next: number | undefined) => {
		contentZIndex = next;
	});
	const portalTarget = $derived.by(() => {
		if (typeof getContainer === "function") return getContainer() ?? undefined;
		return getContainer;
	});

	const effectiveSide = $derived<"left" | "right" | "top" | "bottom">(
		side ??
			(drawerDefaults["side"] === "left" || drawerDefaults["side"] === "right" || drawerDefaults["side"] === "top" || drawerDefaults["side"] === "bottom"
				? drawerDefaults["side"]
				: "right"),
	);
	const effectiveResizable = $derived(
		resizable ?? (typeof drawerDefaults["resizable"] === "boolean" ? drawerDefaults["resizable"] : false),
	);
	const effectivePush = $derived.by<boolean | { distance?: number; scaleStep?: number }>(() => {
		if (push !== undefined) return push;
		const def = drawerDefaults["push"];
		if (typeof def === "boolean" || (def && typeof def === "object")) {
			return def as boolean | { distance?: number; scaleStep?: number };
		}
		return true;
	});
	const effectiveFocusLock = $derived(focusLock ?? config.focusLock ?? true);
	const effectiveMask = $derived(
		mask ?? (typeof drawerDefaults["mask"] === "boolean" ? drawerDefaults["mask"] : true),
	);
	const effectiveClosable = $derived(
		closable ?? (typeof drawerDefaults["closable"] === "boolean" ? drawerDefaults["closable"] : true),
	);
	const effectiveClosedBy = $derived<"any" | "closerequest" | "none" | undefined>(
		closedBy ??
			(drawerDefaults["closedBy"] === "any" || drawerDefaults["closedBy"] === "closerequest" || drawerDefaults["closedBy"] === "none"
				? drawerDefaults["closedBy"]
				: undefined),
	);
	$effect(() => {
		if (!ref) return;
		if (effectiveClosedBy) ref.setAttribute("closedby", effectiveClosedBy);
		else ref.removeAttribute("closedby");
	});
	const effectiveEscToClose = $derived(
		escToClose ??
			(effectiveClosedBy !== undefined
				? effectiveClosedBy !== "none"
				: typeof drawerDefaults["escToClose"] === "boolean"
					? drawerDefaults["escToClose"]
					: true),
	);
	const resolvedCloseLabel = $derived(
		closeLabel ?? componentText(i18n, effectiveLocale, "common.close", config.localeMessages),
	);
	const effectiveUnmountOnExit = $derived(
		destroyOnClose ??
			unmountOnExit ??
			(typeof drawerDefaults["destroyOnClose"] === "boolean"
				? drawerDefaults["destroyOnClose"]
				: typeof drawerDefaults["unmountOnExit"] === "boolean"
					? drawerDefaults["unmountOnExit"]
					: true),
	);
	const effectiveWidth = $derived(
		width ?? (typeof drawerDefaults["width"] === "number" || typeof drawerDefaults["width"] === "string" ? drawerDefaults["width"] : undefined),
	);
	const effectiveHeight = $derived(
		height ?? (typeof drawerDefaults["height"] === "number" || typeof drawerDefaults["height"] === "string" ? drawerDefaults["height"] : undefined),
	);
	const effectiveCloseOnOverlayClick = $derived(
		contentMaskClosable ??
			maskClosable ??
			closeOnOverlayClick ??
			(effectiveClosedBy !== undefined
				? effectiveClosedBy === "any"
				: typeof drawerDefaults["maskClosable"] === "boolean"
					? drawerDefaults["maskClosable"]
					: typeof drawerDefaults["closeOnOverlayClick"] === "boolean"
						? drawerDefaults["closeOnOverlayClick"]
						: true),
	);

	const backdropGuard = createDragSafeBackdropGuard();
	let hasOpened = $state(false);
	let prevOpenState = false;
	$effect.pre(() => {
		if (open) {
			hasOpened = true;
			if (!prevOpenState) backdropGuard.markOpened();
		}
		prevOpenState = open;
	});
	const shouldMount = $derived(open || (!effectiveUnmountOnExit && hasOpened));

	let customSizePx = $state<number | null>(null);
	let stackTick = $state(0);

	function persistCustomSize(sizePx: number): void {
		customSizePx = sizePx;
		if (!storageKey || typeof window === "undefined") return;
		try {
			window.localStorage.setItem(storageKey, String(sizePx));
		} catch {
			// Ignore quota or disabled storage errors.
		}
	}

	$effect(() => {
		if (!storageKey || typeof window === "undefined") return;
		try {
			const stored = Number(window.localStorage.getItem(storageKey));
			if (Number.isFinite(stored) && stored > 0) {
				customSizePx = Math.max(minSize, Math.min(maxSize, Math.round(stored)));
			}
		} catch {
			// Ignore restricted storage errors.
		}
	});

	const pushDepth = $derived.by(() => {
		void stackTick;
		if (!effectivePush || !open || !ref) return 0;
		return countSameSideAbove(ref, effectiveSide);
	});
	const sheetDepth = $derived.by(() => {
		void stackTick;
		if (!open || !ref) return 0;
		return sheetDepthAt(ref);
	});
	const baseZIndex = $derived(
		contentZIndex ?? zIndex ?? (Number.isFinite(config.zIndex) ? config.zIndex : 1000),
	);
	const stackZIndex = $derived(baseZIndex + sheetDepth * 2);

	const pushScaleFactor = $derived.by(() => {
		if (pushDepth <= 0 || !effectivePush) return 1;
		const step = typeof effectivePush === "object" ? (effectivePush.scaleStep ?? 0.015) : 0.015;
		return Number(Math.max(0.92, 1 - pushDepth * Math.max(0, step)).toFixed(4));
	});

	const sizeInlineStyle = $derived.by(() => {
		const parts: string[] = [];
		if (typeof styleProp === "string" && styleProp.trim()) parts.push(styleProp.trim());
		parts.push(`z-index: ${stackZIndex + 1};`);
		if (customSizePx !== null) {
			if (effectiveSide === "left" || effectiveSide === "right") {
				parts.push(`width: ${customSizePx}px; max-width: min(100vw, ${maxSize}px);`);
			} else {
				parts.push(`height: ${customSizePx}px; max-height: min(100vh, ${maxSize}px);`);
			}
		} else {
			if ((effectiveSide === "left" || effectiveSide === "right") && effectiveWidth !== undefined) {
				const w = typeof effectiveWidth === "number" ? `${effectiveWidth}px` : effectiveWidth;
				parts.push(`width: ${w}; max-width: min(100vw, ${w});`);
			}
			if ((effectiveSide === "top" || effectiveSide === "bottom") && effectiveHeight !== undefined) {
				const h = typeof effectiveHeight === "number" ? `${effectiveHeight}px` : effectiveHeight;
				parts.push(`height: ${h}; max-height: min(100vh, ${h});`);
			}
		}
		if (pushDepth > 0 && effectivePush) {
			const dist = typeof effectivePush === "object" ? (effectivePush.distance ?? 180) : 180;
			const offsetPx = pushDepth * dist;
			const sc = pushScaleFactor < 1 ? ` scale(${pushScaleFactor})` : "";
			if (effectiveSide === "right") parts.push(`transform: translateX(-${offsetPx}px)${sc};`);
			else if (effectiveSide === "left") parts.push(`transform: translateX(${offsetPx}px)${sc};`);
			else if (effectiveSide === "top") parts.push(`transform: translateY(${offsetPx}px)${sc};`);
			else parts.push(`transform: translateY(-${offsetPx}px)${sc};`);
		}
		return parts.join(" ") || undefined;
	});

	function getCurrentSizePx(): number {
		if (customSizePx !== null) return customSizePx;
		if (ref) {
			const rect = ref.getBoundingClientRect();
			const measured = effectiveSide === "left" || effectiveSide === "right" ? rect.width : rect.height;
			if (measured > 0) return measured;
		}
		return effectiveSide === "left" || effectiveSide === "right" ? 384 : 320;
	}

	function startEdgeResize(event: PointerEvent) {
		if (!effectiveResizable || !ref) return;
		event.preventDefault();
		const startX = event.clientX;
		const startY = event.clientY;
		const initialSize = getCurrentSizePx();

		function onMove(moveEvent: PointerEvent) {
			const delta =
				effectiveSide === "right"
					? startX - moveEvent.clientX
					: effectiveSide === "left"
						? moveEvent.clientX - startX
						: effectiveSide === "bottom"
							? startY - moveEvent.clientY
							: moveEvent.clientY - startY;
			persistCustomSize(Math.max(minSize, Math.min(maxSize, Math.round(initialSize + delta))));
		}

		function onUp() {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onUp);
		}

		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
		window.addEventListener("pointercancel", onUp);
	}

	function handleResizeKeydown(event: KeyboardEvent) {
		if (!effectiveResizable) return;
		const step = event.shiftKey ? 32 : 16;
		let delta = 0;
		if (effectiveSide === "right") {
			if (event.key === "ArrowLeft") delta = step;
			else if (event.key === "ArrowRight") delta = -step;
		} else if (effectiveSide === "left") {
			if (event.key === "ArrowRight") delta = step;
			else if (event.key === "ArrowLeft") delta = -step;
		} else if (effectiveSide === "bottom") {
			if (event.key === "ArrowUp") delta = step;
			else if (event.key === "ArrowDown") delta = -step;
		} else if (effectiveSide === "top") {
			if (event.key === "ArrowDown") delta = step;
			else if (event.key === "ArrowUp") delta = -step;
		}
		if (delta === 0) return;
		event.preventDefault();
		persistCustomSize(Math.max(minSize, Math.min(maxSize, Math.round(getCurrentSizePx() + delta))));
	}

	function close() {
		const commitClose = () => {
			open = false;
			onClose?.();
		};
		if (onCloseRequest) onCloseRequest(commitClose);
		else commitClose();
	}

	function isContentEditableHost(element: HTMLElement) {
		const contentEditable = element.getAttribute("contenteditable");
		const isEditable = element.isContentEditable || (contentEditable !== null && contentEditable.toLowerCase() !== "false");
		return isEditable && !element.parentElement?.isContentEditable;
	}

	function isVisible(element: HTMLElement) {
		for (let current: HTMLElement | null = element; current; current = current.parentElement) {
			const style = getComputedStyle(current);
			if (style.display === "none" || style.visibility === "hidden") return false;
			if (current === ref) break;
		}
		return true;
	}

	function isTabbable(element: HTMLElement) {
		if (element.matches(":disabled, [aria-disabled='true']")) return false;
		if (element.closest("[hidden], [inert], [aria-hidden='true']")) return false;
		if (element.hasAttribute("tabindex") && element.tabIndex < 0) return false;
		if (!element.hasAttribute("tabindex") && !isContentEditableHost(element) && element.tabIndex < 0) return false;
		return isVisible(element);
	}

	function tabbableElements() {
		return ref ? [...ref.querySelectorAll<HTMLElement>(focusableSelector)].filter(isTabbable) : [];
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!open || !ref || !isTopmostSheet(ref) || !isTopmostOverlayLayer(ref)) return;
		if (event.key === "Escape") {
			if (event.defaultPrevented && !consumeSuppressedLowerEscape()) return;
			if (!effectiveEscToClose) return;
			event.preventDefault();
			close();
			return;
		}
		if (event.defaultPrevented || event.key !== "Tab" || !effectiveFocusLock) return;

		const tabbable = tabbableElements();
		if (tabbable.length === 0) {
			event.preventDefault();
			ref.focus();
			return;
		}

		const first = tabbable[0];
		const last = tabbable.at(-1);
		const activeIndex = tabbable.indexOf(document.activeElement as HTMLElement);
		if (!ref.contains(document.activeElement) || activeIndex === -1) {
			event.preventDefault();
			(event.shiftKey ? last : first)?.focus();
		} else if (event.shiftKey && activeIndex === 0) {
			event.preventDefault();
			last?.focus();
		} else if (!event.shiftKey && activeIndex === tabbable.length - 1) {
			event.preventDefault();
			first?.focus();
		}
	}

	$effect(() => {
		if (!open || !ref) return;
		const panel = ref;
		const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		const unsubscribe = subscribeSheetStack(() => {
			stackTick += 1;
		});
		registerSheet(panel, effectiveSide);
		const releaseScrollLock = acquireBodyScrollLock();
		const releaseEscapeLayer = pushOverlayEscapeLayer(panel);
		void tick().then(() => {
			if (open && ref === panel && isTopmostSheet(panel)) {
				(tabbableElements()[0] ?? panel).focus();
			}
		});
		return () => {
			unsubscribe();
			unregisterSheet(panel);
			releaseEscapeLayer();
			releaseScrollLock();
			const remainingSheet = openSheets.at(-1)?.panel;
			if (!remainingSheet || (previousFocus && remainingSheet.contains(previousFocus))) {
				previousFocus?.focus();
			}
		};
	});
	const recipeClasses = $derived(sheetRecipe());
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: 'Drawer',
			props: { open, side: effectiveSide, resizable: effectiveResizable, loading },
			baseClasses: recipeClasses,
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);

	function attachInvokerTarget(node: HTMLElement): { destroy: () => void } {
		const onInvoker = (ev: Event): void => {
			const cmd =
				(ev as CustomEvent<{ command?: string }>).detail?.command ??
				(ev as Event & { command?: string }).command;
			if (cmd === "show-modal" || cmd === "show-popover") {
				open = true;
			} else if (cmd === "close" || cmd === "request-close" || cmd === "hide-popover") {
				close();
			} else if (cmd === "toggle-popover") {
				if (open) close();
				else open = true;
			}
		};
		node.addEventListener("svadmin:invoker-command", onInvoker);
		node.addEventListener("command", onInvoker);
		return {
			destroy() {
				node.removeEventListener("svadmin:invoker-command", onInvoker);
				node.removeEventListener("command", onInvoker);
			},
		};
	}
</script>

<svelte:document onkeydown={handleKeydown} />

{#if typeof restProps.id === "string" && restProps.id && !shouldMount}
	<span id={restProps.id} hidden aria-hidden="true" data-svadmin-invoker-target="Drawer" use:attachInvokerTarget></span>
{/if}

{#if shouldMount}
	<PopupPortal kind="sheet" {...(portalTarget !== undefined ? { to: portalTarget } : {})}>
	<!-- Overlay -->
	{#if effectiveMask}
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<div
			role="presentation"
			hidden={!open || undefined}
			data-state={open ? "open" : "closed"}
			style={joinInlineStyles(`z-index: ${stackZIndex}`, anatomy.styles.overlay)}
			class={anatomy.classes.overlay}
			onpointerdown={(e) => backdropGuard.onBackdropPointerDown(e)}
			onpointerup={(e) => backdropGuard.onBackdropPointerUp(e)}
			onclick={(e) => { if (effectiveCloseOnOverlayClick && backdropGuard.shouldAllowDismiss(e)) close(); }}
		></div>
	{/if}

	<!-- Sheet panel -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		bind:this={ref}
		use:attachInvokerTarget
		role="dialog"
		aria-modal="true"
		data-slot="sheet"
		data-svadmin-invoker-target="Drawer"
		data-closedby={effectiveClosedBy}
		{tabindex}
		data-side={effectiveSide}
		data-state={open ? "open" : "closed"}
		data-sheet-depth={sheetDepth}
		data-focus-lock={effectiveFocusLock ? "true" : "false"}
		data-loading={loading ? "true" : undefined}
		data-push-depth={pushDepth > 0 ? pushDepth : undefined}
		data-push-scale={pushDepth > 0 ? String(pushScaleFactor) : undefined}
		data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
		hidden={!open || undefined}
		inert={!open || undefined}
		aria-busy={loading ? "true" : undefined}
		class={cn(anatomy.classes.panel, className)}
		style={joinInlineStyles(sizeInlineStyle, anatomy.styles.panel)}
		onpointerdown={() => backdropGuard.onContentPointerDown()}
		{...restProps}
	>
		{#if effectiveResizable}
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions a11y_no_noninteractive_tabindex -->
			<div
				role="separator"
				tabindex={0}
				aria-label={componentText(i18n, effectiveLocale, "sheet.resizeDrawer", config.localeMessages)}
				aria-orientation={effectiveSide === "left" || effectiveSide === "right" ? "vertical" : "horizontal"}
				aria-valuemin={minSize}
				aria-valuemax={maxSize}
				aria-valuenow={customSizePx ?? (effectiveSide === "left" || effectiveSide === "right" ? 384 : 320)}
				data-sheet-resize-handle={effectiveSide}
				class={anatomy.classes.resizeHandle}
				style={anatomy.styles.resizeHandle}
				onpointerdown={startEdgeResize}
				onkeydown={handleResizeKeydown}
			></div>
		{/if}
		{#if loading}
			<div class={anatomy.classes.loading} style={anatomy.styles.loading} role="status" aria-live="polite">
				<span class="svadmin-spin__icon size-5 border-2" aria-hidden="true"></span>
			</div>
		{/if}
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

		<!-- Close button -->
		{#if effectiveClosable}
			<button
				type="button"
				class={anatomy.classes.close}
				style={anatomy.styles.close}
				onclick={close}
			>
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M18 6 6 18"/><path d="m6 6 12 12"/>
				</svg>
				<span class="svadmin-sr-only">{resolvedCloseLabel}</span>
			</button>
		{/if}
	</div>
	</PopupPortal>
{/if}

<style>
	.svadmin-sheet-panel {
		transition:
			transform var(--svadmin-motion-normal, 220ms) var(--svadmin-motion-easing, cubic-bezier(0.16, 1, 0.3, 1)),
			opacity var(--svadmin-motion-fast, 150ms) ease;
	}
	.svadmin-sheet-panel[data-state="open"][data-side="right"] { animation: svadmin-sheet-enter-right 220ms cubic-bezier(0.16, 1, 0.3, 1); }
	.svadmin-sheet-panel[data-state="open"][data-side="left"] { animation: svadmin-sheet-enter-left 220ms cubic-bezier(0.16, 1, 0.3, 1); }
	.svadmin-sheet-panel[data-state="open"][data-side="top"] { animation: svadmin-sheet-enter-top 220ms cubic-bezier(0.16, 1, 0.3, 1); }
	.svadmin-sheet-panel[data-state="open"][data-side="bottom"] { animation: svadmin-sheet-enter-bottom 220ms cubic-bezier(0.16, 1, 0.3, 1); }
	.svadmin-sheet-panel[data-state="closed"] { opacity: 0; pointer-events: none; }
	@keyframes svadmin-sheet-enter-right { from { transform: translateX(100%); opacity: 0.6; } to { transform: translateX(0); opacity: 1; } }
	@keyframes svadmin-sheet-enter-left { from { transform: translateX(-100%); opacity: 0.6; } to { transform: translateX(0); opacity: 1; } }
	@keyframes svadmin-sheet-enter-top { from { transform: translateY(-100%); opacity: 0.6; } to { transform: translateY(0); opacity: 1; } }
	@keyframes svadmin-sheet-enter-bottom { from { transform: translateY(100%); opacity: 0.6; } to { transform: translateY(0); opacity: 1; } }
	@media (prefers-reduced-motion: reduce) {
		.svadmin-sheet-panel { transition: none; animation: none !important; }
	}
</style>
