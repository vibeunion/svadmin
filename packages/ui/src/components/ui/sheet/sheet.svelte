<script lang="ts" module>
	let bodyScrollLockDepth = 0;
	let bodyOverflowBeforeLock = "";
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

	function lockBodyScroll() {
		if (bodyScrollLockDepth === 0) bodyOverflowBeforeLock = document.body.style.overflow;
		bodyScrollLockDepth += 1;
		document.body.style.overflow = "hidden";
	}

	function unlockBodyScroll() {
		bodyScrollLockDepth = Math.max(0, bodyScrollLockDepth - 1);
		if (bodyScrollLockDepth > 0) return;
		document.body.style.overflow = bodyOverflowBeforeLock;
		bodyOverflowBeforeLock = "";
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
</script>

<script lang="ts">
/* eslint-disable svelte/no-unused-svelte-ignore */
	import { tick } from "svelte";
	import PopupPortal from "../popup-portal.svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { useTranslation } from "@svadmin/core/i18n";
	import { useComponentConfig } from "../../component-config.js";
	import { componentText } from "../../component-messages.js";
	import { provideSheetContext } from "./sheet-context.js";
	import type { HTMLAttributes } from "svelte/elements";

	const i18n = useTranslation();
	const config = useComponentConfig();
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
		open?: boolean;
		side?: "left" | "right" | "top" | "bottom";
		resizable?: boolean;
		minSize?: number;
		maxSize?: number;
		width?: number | string;
		height?: number | string;
		mask?: boolean;
		closable?: boolean;
		unmountOnExit?: boolean;
		loading?: boolean;
		push?: boolean;
		onClose?: () => void;
		onCloseRequest?: (close: () => void) => void;
		closeLabel?: string;
		closeOnOverlayClick?: boolean;
	};

	let {
		ref = $bindable(null),
		open = $bindable(false),
		side,
		resizable,
		minSize = 240,
		maxSize = 960,
		width,
		height,
		mask,
		closable,
		unmountOnExit,
		loading = false,
		push,
		onClose,
		onCloseRequest,
		closeLabel = i18n.t("common.close"),
		closeOnOverlayClick,
		class: className,
		style: styleProp,
		tabindex = -1,
		children,
		...restProps
	}: Props = $props();

	let contentMaskClosable = $state<boolean | undefined>(undefined);
	provideSheetContext({
		setMaskClosable: (next) => {
			contentMaskClosable = next;
		},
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
	const effectivePush = $derived(
		push ?? (typeof drawerDefaults["push"] === "boolean" ? drawerDefaults["push"] : true),
	);
	const effectiveMask = $derived(
		mask ?? (typeof drawerDefaults["mask"] === "boolean" ? drawerDefaults["mask"] : true),
	);
	const effectiveClosable = $derived(
		closable ?? (typeof drawerDefaults["closable"] === "boolean" ? drawerDefaults["closable"] : true),
	);
	const effectiveUnmountOnExit = $derived(
		unmountOnExit ?? (typeof drawerDefaults["unmountOnExit"] === "boolean" ? drawerDefaults["unmountOnExit"] : true),
	);
	const effectiveWidth = $derived(
		width ?? (typeof drawerDefaults["width"] === "number" || typeof drawerDefaults["width"] === "string" ? drawerDefaults["width"] : undefined),
	);
	const effectiveHeight = $derived(
		height ?? (typeof drawerDefaults["height"] === "number" || typeof drawerDefaults["height"] === "string" ? drawerDefaults["height"] : undefined),
	);
	const effectiveCloseOnOverlayClick = $derived(
		contentMaskClosable ??
			closeOnOverlayClick ??
			(typeof drawerDefaults["closeOnOverlayClick"] === "boolean" ? drawerDefaults["closeOnOverlayClick"] : true),
	);

	let hasOpened = $state(false);
	$effect.pre(() => {
		if (open) hasOpened = true;
	});
	const shouldMount = $derived(open || (!effectiveUnmountOnExit && hasOpened));

	let customSizePx = $state<number | null>(null);
	let stackTick = $state(0);

	const pushDepth = $derived.by(() => {
		void stackTick;
		if (!effectivePush || !open || !ref) return 0;
		return countSameSideAbove(ref, effectiveSide);
	});

	const sizeInlineStyle = $derived.by(() => {
		const parts: string[] = [];
		if (typeof styleProp === "string" && styleProp.trim()) parts.push(styleProp.trim());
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
		return parts.join(" ") || undefined;
	});

	function startEdgeResize(event: PointerEvent) {
		if (!effectiveResizable || !ref) return;
		event.preventDefault();
		const rect = ref.getBoundingClientRect();
		const startX = event.clientX;
		const startY = event.clientY;
		const initialSize = effectiveSide === "left" || effectiveSide === "right" ? (rect.width || 384) : (rect.height || 320);

		function onMove(moveEvent: PointerEvent) {
			const delta =
				effectiveSide === "right"
					? startX - moveEvent.clientX
					: effectiveSide === "left"
						? moveEvent.clientX - startX
						: effectiveSide === "bottom"
							? startY - moveEvent.clientY
							: moveEvent.clientY - startY;
			customSizePx = Math.max(minSize, Math.min(maxSize, Math.round(initialSize + delta)));
		}

		function onUp() {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
		}

		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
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
		if (event.defaultPrevented || !open || !ref || !isTopmostSheet(ref)) return;
		if (event.key === "Escape") {
			event.preventDefault();
			close();
			return;
		}
		if (event.key !== "Tab") return;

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
		lockBodyScroll();
		void tick().then(() => {
			if (open && ref === panel && isTopmostSheet(panel)) {
				(tabbableElements()[0] ?? panel).focus();
			}
		});
		return () => {
			unsubscribe();
			unregisterSheet(panel);
			unlockBodyScroll();
			const remainingSheet = openSheets.at(-1)?.panel;
			if (!remainingSheet || (previousFocus && remainingSheet.contains(previousFocus))) {
				previousFocus?.focus();
			}
		};
	});
</script>

<svelte:document onkeydown={handleKeydown} />

{#if shouldMount}
	<PopupPortal kind="sheet">
	<!-- Overlay -->
	{#if effectiveMask}
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<div
			role="presentation"
			hidden={!open || undefined}
			class="svadmin-sheet-overlay"
			onclick={() => { if (effectiveCloseOnOverlayClick) close(); }}
		></div>
	{/if}

	<!-- Sheet panel -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		bind:this={ref}
		data-slot="sheet"
		{tabindex}
		data-side={effectiveSide}
		data-loading={loading ? "true" : undefined}
		data-push-depth={pushDepth > 0 ? pushDepth : undefined}
		hidden={!open || undefined}
		aria-busy={loading ? "true" : undefined}
		class={cn("svadmin-sheet-panel", className)}
		style={sizeInlineStyle}
		{...restProps}
	>
		{#if effectiveResizable}
			<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
			<div
				role="separator"
				aria-label={componentText(i18n, i18n.locale, "sheet.resizeDrawer", config.localeMessages)}
				aria-orientation={effectiveSide === "left" || effectiveSide === "right" ? "vertical" : "horizontal"}
				data-sheet-resize-handle={effectiveSide}
				class="svadmin-sheet-resize-handle"
				onpointerdown={startEdgeResize}
			></div>
		{/if}
		{#if loading}
			<div class="absolute inset-0 z-20 flex items-center justify-center bg-background/70" role="status" aria-live="polite">
				<span class="svadmin-spin__icon size-5 border-2" aria-hidden="true"></span>
			</div>
		{/if}
		{@render children?.()}

		<!-- Close button -->
		{#if effectiveClosable}
			<button
				type="button"
				class="svadmin-sheet-close"
				onclick={close}
			>
				<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M18 6 6 18"/><path d="m6 6 12 12"/>
				</svg>
				<span class="svadmin-sr-only">{closeLabel}</span>
			</button>
		{/if}
	</div>
	</PopupPortal>
{/if}
