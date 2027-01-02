<script lang="ts">
	import type { Snippet } from "svelte";
	import { getContext, onMount, tick, untrack } from "svelte";
	import { ChevronLeft, ChevronRight, MoreHorizontal, Plus } from "@lucide/svelte";
	import { useTranslation } from "@svadmin/core/i18n";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { joinInlineStyles } from "../../../semantic-anatomy.js";
	import { tabsRecipe } from "../../../recipes.js";
	import { svadminComponentTokenClasses } from "../../../component-token-classes.js";
	import type { HTMLAttributes } from "svelte/elements";
	import PopupPortal from "../popup-portal.svelte";
	import { hasComponentConfig, isRtlDirection, useComponentConfig } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";
	import {
		getTabsContext,
		type TabsSize,
		type TabsVariant,
		type TabsOrientation,
	} from "./tabs-context.svelte.js";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		variant?: TabsVariant;
		orientation?: TabsOrientation;
		size?: TabsSize;
		scrollable?: boolean;
		justify?: boolean;
		overflow?: "scroll" | "dropdown";
		editable?: boolean;
		addLabel?: string;
		onAdd?: () => void;
		onadd?: () => void;
		extra?: Snippet;
	};

	let {
		ref = $bindable(null),
		variant: variantProp,
		orientation: orientationProp,
		size: sizeProp,
		scrollable = false,
		justify = false,
		overflow = "scroll",
		editable = false,
		addLabel,
		onAdd,
		onadd,
		extra,
		class: className,
		style: styleProp,
		children,
		...restProps
	}: Props = $props();

	const i18n = useTranslation();
	const config = useComponentConfig();
	const configActive = hasComponentConfig();
	const tabsAddCtx = getContext<
		| {
				readonly editable: boolean;
				readonly addLabel: string;
				readonly onAdd?: (() => void) | undefined;
				registerList: () => () => void;
		  }
		| undefined
	>(Symbol.for("svadmin-tabs-add-context"));
	$effect(() => {
		return untrack(() => tabsAddCtx?.registerList());
	});
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? config.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const hasRootAdd = $derived(Boolean(tabsAddCtx?.editable && tabsAddCtx?.onAdd));
	const effectiveEditable = $derived(editable || hasRootAdd);
	const resolvedAddLabel = $derived(
		addLabel ?? (hasRootAdd ? tabsAddCtx?.addLabel : undefined) ?? componentText(i18n, effectiveLocale, "tabs.add", config.localeMessages),
	);
	const isRtl = $derived(isRtlDirection(ref, config.direction));
	const scrollPrevLabel = $derived(
		componentText(i18n, effectiveLocale, isRtl ? "tabs.scrollRight" : "tabs.scrollLeft", config.localeMessages),
	);
	const scrollNextLabel = $derived(
		componentText(i18n, effectiveLocale, isRtl ? "tabs.scrollLeft" : "tabs.scrollRight", config.localeMessages),
	);
	const moreTabsLabel = $derived(
		componentText(i18n, effectiveLocale, "tabs.more", config.localeMessages),
	);

	let tabs = $derived.by(() => {
		try {
			return getTabsContext();
		} catch {
			return null;
		}
	});

	const variant = $derived(variantProp ?? tabs?.variant ?? "line");
	const orientation = $derived(orientationProp ?? tabs?.orientation ?? "horizontal");
	const tabPosition = $derived(tabs?.tabPosition ?? "top");
	const size = $derived(sizeProp ?? tabs?.size ?? "default");

	interface OverflowTabItem {
		value: string;
		label: string;
	}

	let dropdownOpen = $state(false);
	let hasOverflow = $state(false);
	let canScrollPrev = $state(false);
	let canScrollNext = $state(false);
	let overflowItems = $state<OverflowTabItem[]>([]);
	let overflowMenuEl = $state<HTMLDivElement | null>(null);
	let overflowTriggerEl = $state<HTMLButtonElement | null>(null);
	let overflowPopoverEl = $state<HTMLDivElement | null>(null);
	let popoverCoords = $state<{ top: number; left: number }>({ top: 0, left: 0 });
	let cachedRtlScrollModel = $state<"negative" | "zero-origin" | null>(null);
	let inkBarStyle = $state<{ offset: number; size: number; visible: boolean }>({ offset: 0, size: 0, visible: false });

	function syncInkBar(): void {
		if (!ref || variant !== "line") {
			inkBarStyle = { offset: 0, size: 0, visible: false };
			return;
		}
		const activeEl = ref.querySelector<HTMLElement>('[data-slot="tabs-trigger"][data-state="active"]');
		if (!activeEl) {
			inkBarStyle = { offset: 0, size: 0, visible: false };
			return;
		}
		const size = orientation === "vertical" ? activeEl.offsetHeight : activeEl.offsetWidth;
		let offset = orientation === "vertical" ? activeEl.offsetTop : activeEl.offsetLeft;
		if (
			orientation !== "vertical" &&
			activeEl.offsetParent &&
			activeEl.offsetParent !== ref &&
			typeof activeEl.getBoundingClientRect === "function" &&
			typeof ref.getBoundingClientRect === "function"
		) {
			const activeRect = activeEl.getBoundingClientRect();
			const listRect = ref.getBoundingClientRect();
			if (activeRect.width > 0 && listRect.width > 0) {
				offset = Math.round(activeRect.left - listRect.left + ref.scrollLeft);
			}
		}
		inkBarStyle = { offset, size, visible: size > 0 };
	}

	function resolveRtlScrollModel(el: HTMLElement): "negative" | "zero-origin" {
		if (el.scrollLeft < 0) {
			cachedRtlScrollModel = "negative";
			return "negative";
		}
		if (el.scrollLeft > 0) {
			cachedRtlScrollModel = "zero-origin";
			return "zero-origin";
		}
		if (cachedRtlScrollModel) return cachedRtlScrollModel;
		const prev = el.scrollLeft;
		try {
			el.scrollLeft = -1;
			const supportsNegative = el.scrollLeft < 0;
			el.scrollLeft = prev;
			cachedRtlScrollModel = supportsNegative ? "negative" : "zero-origin";
		} catch {
			cachedRtlScrollModel = "zero-origin";
		}
		return cachedRtlScrollModel;
	}

	function syncOverflowState() {
		if (!ref || orientation !== "horizontal") {
			hasOverflow = false;
			canScrollPrev = false;
			canScrollNext = false;
			overflowItems = [];
			return;
		}
		const maxScroll = Math.max(0, ref.scrollWidth - ref.clientWidth);
		const overflowing = ref.scrollWidth > ref.clientWidth + 1;
		hasOverflow = overflowing;
		if (!overflowing) {
			canScrollPrev = false;
			canScrollNext = false;
			overflowItems = [];
			return;
		}
		const rtl = isRtlDirection(ref, config.direction);
		const scrollModel = rtl ? resolveRtlScrollModel(ref) : "zero-origin";
		const offsetFromStart = rtl && scrollModel === "negative" ? -ref.scrollLeft : ref.scrollLeft;
		canScrollPrev = offsetFromStart > 1;
		canScrollNext = offsetFromStart < maxScroll - 1;
		if (overflow !== "dropdown" || !overflowing) {
			overflowItems = [];
			return;
		}
		const tabBtns = Array.from(ref.querySelectorAll<HTMLElement>('[role="tab"]'));
		const listRect = ref.getBoundingClientRect();
		const items: OverflowTabItem[] = [];
		for (const btn of tabBtns) {
			const val = btn.dataset['value'] ?? btn.getAttribute('data-value') ?? btn.textContent?.trim() ?? '';
			const label = btn.textContent?.trim() || val;
			if (!val) continue;
			const rect = btn.getBoundingClientRect();
			if (rect.right > listRect.right + 1 || rect.left < listRect.left - 1) {
				items.push({ value: val, label });
			}
		}
		overflowItems = items.length > 0
			? items
			: tabBtns.map((btn) => ({
				value: btn.dataset['value'] ?? btn.getAttribute('data-value') ?? btn.textContent?.trim() ?? '',
				label: btn.textContent?.trim() ?? '',
			})).filter((item) => item.value !== '');
	}

	function scrollTabs(direction: "prev" | "next") {
		if (!ref) return;
		const rtl = isRtlDirection(ref, config.direction);
		const scrollModel = rtl ? resolveRtlScrollModel(ref) : "zero-origin";
		const step = 160;
		const sign = rtl && scrollModel === "negative" ? -1 : 1;
		const delta = (direction === "next" ? step : -step) * sign;
		if (typeof ref.scrollBy === 'function') {
			ref.scrollBy({ left: delta, behavior: 'smooth' });
		} else {
			ref.scrollLeft += delta;
		}
		syncOverflowState();
	}

	function updatePopoverPosition() {
		if (!overflowTriggerEl || typeof window === 'undefined') return;
		const rect = overflowTriggerEl.getBoundingClientRect();
		const width = overflowPopoverEl?.offsetWidth || 144;
		const height = overflowPopoverEl?.offsetHeight || 160;
		const gutter = 8;
		const rtl = isRtlDirection(overflowTriggerEl, config.direction);
		const rawLeft = rtl ? rect.left : rect.right - width;
		const left = Math.max(gutter, Math.min(rawLeft, Math.max(gutter, window.innerWidth - width - gutter)));
		const spaceBelow = window.innerHeight - rect.bottom;
		const top = spaceBelow < height + gutter && rect.top > spaceBelow
			? Math.max(gutter, rect.top - height - 4)
			: Math.min(rect.bottom + 4, Math.max(gutter, window.innerHeight - height - gutter));
		popoverCoords = { top: Math.round(top), left: Math.round(left) };
	}

	function handleOverflowPopoverKeydown(e: KeyboardEvent) {
		const buttons = Array.from(
			overflowPopoverEl?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
		);
		const active = document.activeElement as HTMLButtonElement | null;
		const idx = active ? buttons.indexOf(active) : -1;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (buttons.length > 0) buttons[(idx + 1) % buttons.length]?.focus();
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (buttons.length > 0) buttons[(idx - 1 + buttons.length) % buttons.length]?.focus();
		} else if (e.key === 'Home') {
			e.preventDefault();
			buttons[0]?.focus();
		} else if (e.key === 'End') {
			e.preventDefault();
			buttons[buttons.length - 1]?.focus();
		} else if (e.key === 'Escape') {
			e.preventDefault();
			dropdownOpen = false;
			overflowTriggerEl?.focus();
		}
	}

	$effect(() => {
		if (!dropdownOpen || typeof document === 'undefined') return;
		updatePopoverPosition();
		const frame = typeof requestAnimationFrame === 'function'
			? requestAnimationFrame(() => updatePopoverPosition())
			: 0;
		const onDocClick = (e: MouseEvent) => {
			const target = e.target as Node | null;
			if (target && !overflowMenuEl?.contains(target) && !overflowPopoverEl?.contains(target)) {
				dropdownOpen = false;
			}
		};
		const onDocKeydown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.preventDefault();
				dropdownOpen = false;
				overflowTriggerEl?.focus();
			}
		};
		const onMove = () => updatePopoverPosition();
		document.addEventListener('click', onDocClick, true);
		document.addEventListener('keydown', onDocKeydown, true);
		window.addEventListener('scroll', onMove, true);
		window.addEventListener('resize', onMove);
		return () => {
			if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
			document.removeEventListener('click', onDocClick, true);
			document.removeEventListener('keydown', onDocKeydown, true);
			window.removeEventListener('scroll', onMove, true);
			window.removeEventListener('resize', onMove);
		};
	});

	onMount(() => {
		if (!ref || typeof ResizeObserver === 'undefined') return;
		syncOverflowState();
		const ro = new ResizeObserver(() => syncOverflowState());
		ro.observe(ref);
		return () => ro.disconnect();
	});

	$effect(() => {
		void [overflow, orientation, variant, tabs?.value, isRtl];
		syncOverflowState();
		void tick().then(syncInkBar);
	});

	onMount(() => {
		if (!ref || typeof ResizeObserver === "undefined") {
			syncInkBar();
			return;
		}
		syncInkBar();
		const ro = new ResizeObserver(() => syncInkBar());
		ro.observe(ref);
		return () => ro.disconnect();
	});
	const tabStyles = $derived(
		tabsRecipe({
			orientation,
			hasExtra: Boolean(extra),
			classNames: tabs?.classNames,
		})
	);
</script>

<div class={tabStyles.bar} style={tabs?.anatomy?.styles.bar}>
	{#if (scrollable || overflow === "scroll") && orientation === "horizontal" && hasOverflow}
		<button
			type="button"
			class="inline-flex size-7 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100"
			data-slot="tabs-scroll-prev"
			aria-label={scrollPrevLabel}
			disabled={!canScrollPrev}
			onclick={() => scrollTabs("prev")}
		>
			<ChevronLeft size={14} class="rtl:rotate-180" aria-hidden="true" />
		</button>
	{/if}
	<div
		bind:this={ref}
		data-slot="tabs-list"
		class={cn(
			"relative",
			tabStyles.list,
			svadminComponentTokenClasses.tabsLineList,
			(scrollable || overflow === "scroll" || overflow === "dropdown") && "max-w-full overflow-x-auto [scrollbar-width:thin] data-[orientation=vertical]:max-h-full data-[orientation=vertical]:overflow-x-visible data-[orientation=vertical]:overflow-y-auto [&_.svadmin-tabs-trigger]:shrink-0",
			justify && "flex-1 [&>*]:flex-1",
			orientation === "vertical" && "flex-col items-stretch",
			variant === "line" && inkBarStyle.visible && "[&_[data-slot=tabs-trigger]]:after:opacity-0 [&_[data-slot=tabs-trigger]]:after:scale-x-0",
			className,
		)}
		role="tablist"
		aria-orientation={orientation}
		data-variant={variant}
		data-orientation={orientation}
		data-tab-position={tabPosition}
		data-size={size}
		data-justify={justify ? "true" : undefined}
		data-overflow={overflow}
		data-has-ink-bar={variant === "line" && inkBarStyle.visible ? "true" : undefined}
		style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, tabs?.anatomy?.styles.list)}
		onscroll={() => {
			syncOverflowState();
			syncInkBar();
		}}
		{...restProps}
	>
		{@render children?.()}
		{#if variant === "line" && inkBarStyle.visible}
			<span
				class={cn("svadmin-tabs-ink-bar pointer-events-none absolute z-1 rounded-[var(--border-radius-small,2px)] bg-[var(--svadmin-tabs-ink-bar-color,var(--primary))] transition-[transform,width,height,opacity] duration-[var(--svadmin-duration-2,200ms)] ease-[var(--svadmin-easing-standard,ease)] motion-reduce:transition-none", orientation === "vertical" ? (tabPosition === "right" ? "top-0 -start-px end-auto w-0.5" : "top-0 -end-px w-0.5") : cn("-bottom-px left-0 h-0.5", tabPosition === "bottom" && "-top-px bottom-auto"))}
				data-svadmin-tabs-ink-bar
				aria-hidden="true"
				style={orientation === "vertical"
					? `transform: translateY(${inkBarStyle.offset}px); height: ${inkBarStyle.size}px;`
					: `transform: translateX(${inkBarStyle.offset}px); width: ${inkBarStyle.size}px;`}
			></span>
		{/if}
	</div>
	{#if (scrollable || overflow === "scroll") && orientation === "horizontal" && hasOverflow}
		<button
			type="button"
			class="inline-flex size-7 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100"
			data-slot="tabs-scroll-next"
			aria-label={scrollNextLabel}
			disabled={!canScrollNext}
			onclick={() => scrollTabs("next")}
		>
			<ChevronRight size={14} class="rtl:rotate-180" aria-hidden="true" />
		</button>
	{/if}
	{#if overflow === "dropdown" && orientation === "horizontal" && hasOverflow}
		<div bind:this={overflowMenuEl} class="relative shrink-0" data-slot="tabs-overflow-menu">
			<button
				bind:this={overflowTriggerEl}
				type="button"
				class="svadmin-tabs-overflow-btn inline-flex size-7 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
				data-slot="tabs-overflow-trigger"
				aria-label={moreTabsLabel}
				aria-expanded={dropdownOpen}
				onclick={() => {
					syncOverflowState();
					dropdownOpen = !dropdownOpen;
				}}
				onkeydown={(e) => {
					if (e.key === 'Escape' && dropdownOpen) {
						e.preventDefault();
						dropdownOpen = false;
					} else if (e.key === 'ArrowDown') {
						e.preventDefault();
						if (!dropdownOpen) {
							syncOverflowState();
							dropdownOpen = true;
						}
						void tick().then(() => {
							overflowPopoverEl?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
						});
					}
				}}
			>
				<MoreHorizontal size={14} aria-hidden="true" />
			</button>
			{#if dropdownOpen}
				<PopupPortal kind="popover" anchor={overflowTriggerEl}>
					<div
						bind:this={overflowPopoverEl}
						class="svadmin-tabs-overflow-popover min-w-36 rounded-md border border-border bg-popover p-1 text-xs text-popover-foreground shadow-md"
						style:position="fixed"
						style:top={`${popoverCoords.top}px`}
						style:left={`${popoverCoords.left}px`}
						style:z-index={configActive ? (Number.isFinite(config.zIndex) ? config.zIndex + 50 : 1050) : 'var(--svadmin-z-index-popup, 1050)'}
						role="menu"
						tabindex="-1"
						data-slot="tabs-overflow-popover"
						onkeydown={handleOverflowPopoverKeydown}
					>
						{#each overflowItems as entry (entry.value)}
							<button
								type="button"
								role="menuitem"
								class={cn(
									"flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-start hover:bg-muted",
									tabs?.value === entry.value && "bg-primary/10 text-primary font-medium",
								)}
								onclick={() => {
									tabs?.select(entry.value);
									dropdownOpen = false;
								}}
							>
								<span class="truncate">{entry.label}</span>
							</button>
						{/each}
					</div>
				</PopupPortal>
			{/if}
		</div>
	{/if}
	{#if effectiveEditable}
		<button
			type="button"
			class="svadmin-editable-tabs__add inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-sm border border-dashed border-border bg-transparent px-2.5 py-1 text-sv-body text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
			data-slot="tabs-add"
			aria-label={resolvedAddLabel}
			onclick={() => {
				if (onAdd || onadd) {
					onAdd?.();
					onadd?.();
				} else {
					tabsAddCtx?.onAdd?.();
				}
			}}
		>
			<Plus size={14} aria-hidden="true" />
			<span>{resolvedAddLabel}</span>
		</button>
	{/if}
	{#if extra}
		<div class="svadmin-tabs-extra shrink-0" data-slot="tabs-extra">
			{@render extra()}
		</div>
	{/if}
</div>
