<script lang="ts">
	import { Popover as PopoverPrimitive } from "bits-ui";
	import { onDestroy, setContext } from "svelte";
	import {
		POPOVER_TRIGGER_CONTEXT_KEY,
		type PopoverTriggerContextValue,
		type PopoverTriggerMode,
	} from "./popover-context.js";

	type Props = PopoverPrimitive.RootProps & {
		trigger?: PopoverTriggerMode;
		openDelay?: number;
		closeDelay?: number;
	};

	let {
		open = $bindable(false),
		onOpenChange,
		trigger = "click",
		openDelay = 80,
		closeDelay = 120,
		children,
		...restProps
	}: Props = $props();

	let openTimer: ReturnType<typeof setTimeout> | null = null;
	let closeTimer: ReturnType<typeof setTimeout> | null = null;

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
		open = next;
		onOpenChange?.(next);
	}

	function handleOpenChange(next: boolean): void {
		clearTimers();
		onOpenChange?.(next);
	}

	const ctx: PopoverTriggerContextValue = {
		getTrigger: () => trigger,
		setOpen,
		cancelClose: () => {
			if (closeTimer) {
				clearTimeout(closeTimer);
				closeTimer = null;
			}
		},
		scheduleClose: () => {
			if (trigger !== "hover") return;
			if (openTimer) {
				clearTimeout(openTimer);
				openTimer = null;
			}
			if (closeTimer) clearTimeout(closeTimer);
			closeTimer = setTimeout(() => {
				closeTimer = null;
				setOpen(false);
			}, closeDelay);
		},
		scheduleOpen: () => {
			if (trigger !== "hover") return;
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
		},
	};

	setContext(POPOVER_TRIGGER_CONTEXT_KEY, ctx);

	onDestroy(() => {
		clearTimers();
	});
</script>

<PopoverPrimitive.Root bind:open onOpenChange={handleOpenChange} {...restProps}>
	{@render children?.()}
</PopoverPrimitive.Root>
