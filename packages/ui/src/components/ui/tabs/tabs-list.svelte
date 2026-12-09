<script lang="ts">
	import type { Snippet } from "svelte";
	import { onMount } from "svelte";
	import { ChevronLeft, ChevronRight, MoreHorizontal, Plus } from "@lucide/svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";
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
		addLabel = "Add tab",
		onAdd,
		onadd,
		extra,
		class: className,
		children,
		...restProps
	}: Props = $props();

	let tabs = $derived.by(() => {
		try {
			return getTabsContext();
		} catch {
			return null;
		}
	});

	const variant = $derived(variantProp ?? tabs?.variant ?? "default");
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

	function syncOverflowState() {
		if (!ref || orientation !== "horizontal") {
			hasOverflow = false;
			canScrollPrev = false;
			canScrollNext = false;
			overflowItems = [];
			return;
		}
		const overflowing = ref.scrollWidth > ref.clientWidth + 1;
		hasOverflow = overflowing;
		canScrollPrev = overflowing && ref.scrollLeft > 1;
		canScrollNext = overflowing && ref.scrollLeft + ref.clientWidth < ref.scrollWidth - 1;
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

	function scrollTabs(delta: number) {
		if (!ref) return;
		if (typeof ref.scrollBy === 'function') {
			ref.scrollBy({ left: delta, behavior: 'smooth' });
		} else {
			ref.scrollLeft += delta;
		}
		syncOverflowState();
	}

	$effect(() => {
		if (!dropdownOpen || typeof document === 'undefined') return;
		const onDocClick = (e: MouseEvent) => {
			const target = e.target as Node | null;
			if (target && !overflowMenuEl?.contains(target)) {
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
		document.addEventListener('click', onDocClick, true);
		document.addEventListener('keydown', onDocKeydown, true);
		return () => {
			document.removeEventListener('click', onDocClick, true);
			document.removeEventListener('keydown', onDocKeydown, true);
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
		void [overflow, orientation, tabs?.value];
		syncOverflowState();
	});
</script>

<div
	class={cn(
		"svadmin-tabs-bar flex items-center gap-2 relative",
		orientation === "vertical" && "flex-col items-stretch",
		extra && "justify-between",
	)}
>
	{#if (scrollable || overflow === "scroll") && orientation === "horizontal" && hasOverflow}
		<button
			type="button"
			class="svadmin-tabs-scroll-btn inline-flex size-7 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
			data-slot="tabs-scroll-prev"
			aria-label="Scroll tabs left"
			disabled={!canScrollPrev}
			onclick={() => scrollTabs(-160)}
		>
			<ChevronLeft size={14} aria-hidden="true" />
		</button>
	{/if}
	<div
		bind:this={ref}
		data-slot="tabs-list"
		class={cn(
			"svadmin-tabs-list",
			(scrollable || overflow === "scroll" || overflow === "dropdown") && "svadmin-tabs-list--scroll",
			justify && "flex-1 [&>*]:flex-1",
			orientation === "vertical" && "flex-col items-stretch",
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
		onscroll={syncOverflowState}
		{...restProps}
	>
		{@render children?.()}
	</div>
	{#if (scrollable || overflow === "scroll") && orientation === "horizontal" && hasOverflow}
		<button
			type="button"
			class="svadmin-tabs-scroll-btn inline-flex size-7 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
			data-slot="tabs-scroll-next"
			aria-label="Scroll tabs right"
			disabled={!canScrollNext}
			onclick={() => scrollTabs(160)}
		>
			<ChevronRight size={14} aria-hidden="true" />
		</button>
	{/if}
	{#if overflow === "dropdown" && orientation === "horizontal" && hasOverflow}
		<div bind:this={overflowMenuEl} class="relative shrink-0" data-slot="tabs-overflow-menu">
			<button
				bind:this={overflowTriggerEl}
				type="button"
				class="svadmin-tabs-overflow-btn inline-flex size-7 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
				data-slot="tabs-overflow-trigger"
				aria-label="More tabs"
				aria-expanded={dropdownOpen}
				onclick={() => {
					syncOverflowState();
					dropdownOpen = !dropdownOpen;
				}}
				onkeydown={(e) => {
					if (e.key === 'Escape' && dropdownOpen) {
						e.preventDefault();
						dropdownOpen = false;
					}
				}}
			>
				<MoreHorizontal size={14} aria-hidden="true" />
			</button>
			{#if dropdownOpen}
				<div
					class="svadmin-tabs-overflow-popover absolute end-0 top-full z-40 mt-1 min-w-36 rounded-md border border-border bg-popover p-1 text-xs text-popover-foreground shadow-md"
					role="menu"
					tabindex="-1"
					data-slot="tabs-overflow-popover"
					onkeydown={(e) => {
						if (e.key === 'Escape') {
							e.preventDefault();
							dropdownOpen = false;
							overflowTriggerEl?.focus();
						}
					}}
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
			{/if}
		</div>
	{/if}
	{#if editable}
		<button
			type="button"
			class="svadmin-editable-tabs__add shrink-0"
			data-slot="tabs-add"
			aria-label={addLabel}
			onclick={() => {
				onAdd?.();
				onadd?.();
			}}
		>
			<Plus size={14} aria-hidden="true" />
			<span>{addLabel}</span>
		</button>
	{/if}
	{#if extra}
		<div class="svadmin-tabs-extra shrink-0" data-slot="tabs-extra">
			{@render extra()}
		</div>
	{/if}
</div>
