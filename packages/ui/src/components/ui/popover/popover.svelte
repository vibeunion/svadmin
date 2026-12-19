<script lang="ts">
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { onDestroy, setContext } from "svelte";
	import { useComponentConfig } from "../../component-config.js";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import {
		POPOVER_TRIGGER_CONTEXT_KEY,
		type PopoverTriggerAction,
		type PopoverTriggerContextValue,
		type PopoverTriggerMode,
	} from "./popover-context.js";

	type Props = PopoverPrimitive.RootProps & {
		trigger?: PopoverTriggerMode;
		openDelay?: number;
		closeDelay?: number;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Popover">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Popover">> | undefined;
	};

	let {
		open = $bindable(false),
		onOpenChange,
		trigger = "click",
		openDelay = 80,
		closeDelay = 120,
		classNames,
		styles: slotStyles,
		children,
		...restProps
	}: Props = $props();

	let openTimer: ReturnType<typeof setTimeout> | null = null;
	let closeTimer: ReturnType<typeof setTimeout> | null = null;
	let scopeEl = $state<HTMLElement | null>(null);
	let contentEl = $state<HTMLElement | null>(null);
	let isHovering = false;
	let isFocused = false;
	let suppressNextClickToggle = false;
	const config = useComponentConfig();
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: "Popover",
			props: { open, trigger },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);

	const triggers = $derived<PopoverTriggerAction[]>(
		Array.isArray(trigger) ? trigger : [trigger],
	);
	function hasTrigger(action: PopoverTriggerAction): boolean {
		return triggers.includes(action);
	}

	function clearTimers(): void {
		if (openTimer) {
			clearTimeout(openTimer);
			openTimer = null;
		}
		if (closeTimer) {
			clearTimeout(closeTimer);
			closeTimer = null;
		}
	}

	function setOpen(next: boolean): void {
		clearTimers();
		if (!next) {
			isHovering = false;
			isFocused = false;
		}
		open = next;
		onOpenChange?.(next);
	}

	function handleBitsOpenChange(next: boolean): void {
		if (suppressNextClickToggle) {
			suppressNextClickToggle = false;
			return;
		}
		clearTimers();
		if (!next) {
			isHovering = false;
			isFocused = false;
		}
		open = next;
		onOpenChange?.(next);
	}

	function scheduleCloseInternal(): void {
		if (openTimer) {
			clearTimeout(openTimer);
			openTimer = null;
		}
		if (closeTimer) clearTimeout(closeTimer);
		closeTimer = setTimeout(() => {
			closeTimer = null;
			if ((hasTrigger("hover") && isHovering) || (hasTrigger("focus") && isFocused)) return;
			setOpen(false);
		}, closeDelay);
	}

	function scheduleOpenInternal(): void {
		if (closeTimer) {
			clearTimeout(closeTimer);
			closeTimer = null;
		}
		if (openTimer) clearTimeout(openTimer);
		if (openDelay <= 0) {
			setOpen(true);
			return;
		}
		openTimer = setTimeout(() => {
			openTimer = null;
			setOpen(true);
		}, openDelay);
	}

	const ctx: PopoverTriggerContextValue = {
		getTrigger: () => trigger,
		hasTrigger,
		setOpen,
		cancelClose: () => {
			if (closeTimer) {
				clearTimeout(closeTimer);
				closeTimer = null;
			}
		},
		scheduleClose: () => {
			if (!hasTrigger("hover")) return;
			scheduleCloseInternal();
		},
		scheduleOpen: () => {
			if (!hasTrigger("hover")) return;
			scheduleOpenInternal();
		},
		setContentNode: (node) => {
			contentEl = node;
		},
		notifyContentFocusOut: (event) => {
			if (!hasTrigger("focus")) return;
			const next = event.relatedTarget as Node | null;
			if (next && (scopeEl?.contains(next) || contentEl?.contains(next))) return;
			isFocused = false;
			if (hasTrigger("hover") && isHovering) return;
			setOpen(false);
		},
		notifyContentMouseEnter: () => {
			if (!hasTrigger("hover")) return;
			isHovering = true;
			ctx.cancelClose();
		},
		notifyContentMouseLeave: () => {
			if (!hasTrigger("hover")) return;
			isHovering = false;
			scheduleCloseInternal();
		},
		getAnatomy: () => anatomy,
	};

	setContext(POPOVER_TRIGGER_CONTEXT_KEY, ctx);

	onDestroy(() => {
		clearTimers();
	});

	function isInsideContent(target: EventTarget | null): boolean {
		return target instanceof Node && Boolean(contentEl?.contains(target));
	}

	function handleScopeClickCapture(event: MouseEvent): void {
		if (hasTrigger("click") || isInsideContent(event.target)) return;
		suppressNextClickToggle = true;
		queueMicrotask(() => {
			suppressNextClickToggle = false;
		});
	}

	function handleScopeMouseEnter(event: MouseEvent): void {
		if (!hasTrigger("hover") || isInsideContent(event.target)) return;
		isHovering = true;
		ctx.cancelClose();
		scheduleOpenInternal();
	}

	function handleScopeMouseLeave(event: MouseEvent): void {
		if (!hasTrigger("hover") || isInsideContent(event.target)) return;
		const next = event.relatedTarget as Node | null;
		if (next && contentEl?.contains(next)) return;
		isHovering = false;
		scheduleCloseInternal();
	}

	function handleScopeFocusIn(event: FocusEvent): void {
		if (!hasTrigger("focus") || isInsideContent(event.target)) return;
		isFocused = true;
		ctx.cancelClose();
		setOpen(true);
	}

	function handleScopeFocusOut(event: FocusEvent): void {
		if (!hasTrigger("focus") || isInsideContent(event.target)) return;
		const next = event.relatedTarget as Node | null;
		if (next && (scopeEl?.contains(next) || contentEl?.contains(next))) return;
		isFocused = false;
		if (hasTrigger("hover") && isHovering) return;
		setOpen(false);
	}

	function handleScopeContextMenu(event: MouseEvent): void {
		if (!hasTrigger("contextMenu") || isInsideContent(event.target)) return;
		event.preventDefault();
		setOpen(true);
	}
</script>

<PopoverPrimitive.Root bind:open={() => open, handleBitsOpenChange} {...restProps}>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<span
		bind:this={scopeEl}
		class="contents"
		onclickcapture={handleScopeClickCapture}
		onmouseenter={handleScopeMouseEnter}
		onmouseleave={handleScopeMouseLeave}
		onfocusin={handleScopeFocusIn}
		onfocusout={handleScopeFocusOut}
		oncontextmenu={handleScopeContextMenu}
	>
		{@render children?.()}
	</span>
</PopoverPrimitive.Root>
