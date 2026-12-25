<script lang="ts">
	import { onDestroy, setContext } from "svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { useComponentConfig } from "../../component-config.js";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import type { HTMLAttributes } from "svelte/elements";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		open?: boolean;
		onOpenChange?: (open: boolean) => void;
		trigger?: "click" | "hover" | "contextMenu";
		closeDelay?: number;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Dropdown">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Dropdown">> | undefined;
	};

	let {
		ref = $bindable(null),
		open = $bindable(false),
		onOpenChange,
		trigger = "click",
		closeDelay = 120,
		classNames,
		styles: slotStyles,
		class: className,
		children,
		...restProps
	}: Props = $props();

	let closeTimer: ReturnType<typeof setTimeout> | null = null;
	// 溢出菜单可以挂到 body。点击判断必须把这块节点算进去，否则捕获阶段会先把菜单卸掉。
	const contentBridge: { node: HTMLElement | null } = { node: null };
	const subContentNodes = new Set<HTMLElement>();

	function cancelClose() {
		if (closeTimer) {
			clearTimeout(closeTimer);
			closeTimer = null;
		}
	}

	function setOpen(next: boolean) {
		cancelClose();
		open = next;
		onOpenChange?.(next);
	}

	function scheduleClose() {
		if (trigger !== "hover") return;
		cancelClose();
		closeTimer = setTimeout(() => {
			closeTimer = null;
			setOpen(false);
		}, closeDelay);
	}

	function handleClickOutside(e: MouseEvent) {
		const target = e.target;
		if (!(target instanceof Node)) return;
		if (ref?.contains(target) || contentBridge.node?.contains(target)) return;
		for (const subNode of subContentNodes) {
			if (subNode.contains(target)) return;
		}
		setOpen(false);
	}

	const config = useComponentConfig();
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: "Dropdown",
			props: { open, trigger },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);
	setContext("svadmin-dropdown-anatomy", () => anatomy);
	setContext("svadmin-dropdown-open", () => open);
	setContext("svadmin-dropdown-content", contentBridge);
	setContext("svadmin-dropdown-sub-nodes", {
		register(node: HTMLElement) {
			subContentNodes.add(node);
			return () => {
				subContentNodes.delete(node);
			};
		},
	});
	setContext("svadmin-dropdown-root", () => ref);
	setContext("svadmin-dropdown-trigger-mode", () => trigger);
	setContext("svadmin-dropdown-set-open", setOpen);
	setContext("svadmin-dropdown-hover", { cancelClose, scheduleClose });
	setContext("svadmin-dropdown-toggle", () => {
		setOpen(!open);
	});

	function handleDocumentKeydown(e: KeyboardEvent) {
		if (e.defaultPrevented) return;
		if (e.key === "Escape") {
			e.preventDefault();
			setOpen(false);
			const triggerEl = ref?.querySelector<HTMLElement>('[data-slot="dropdown-menu-trigger"]');
			triggerEl?.focus();
		}
	}

	$effect(() => {
		if (open) {
			document.addEventListener('click', handleClickOutside, true);
			document.addEventListener('keydown', handleDocumentKeydown, true);
			return () => {
				document.removeEventListener('click', handleClickOutside, true);
				document.removeEventListener('keydown', handleDocumentKeydown, true);
			};
		}
	});

	onDestroy(() => {
		cancelClose();
	});
</script>

<div
	bind:this={ref}
	data-slot="dropdown-menu"
	class={cn("svadmin-dropdown-menu relative inline-block", className)}
	{...restProps}
>
	{@render children?.()}
</div>
