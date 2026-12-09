<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";
	import {
		setTabsContext,
		type TabsVariant,
		type TabsOrientation,
		type TabsPosition,
		type TabsSize,
	} from "./tabs-context.svelte.js";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		value?: string;
		activeTab?: string;
		defaultValue?: string;
		defaultActiveTab?: string;
		type?: TabsVariant;
		variant?: TabsVariant;
		orientation?: TabsOrientation;
		direction?: TabsOrientation;
		tabPosition?: TabsPosition;
		position?: TabsPosition;
		size?: TabsSize;
		editable?: boolean;
		destroyOnHide?: boolean;
		lazyload?: boolean;
		onValueChange?: (value: string) => void;
		onChange?: (value: string) => void;
		onchange?: (value: string) => void;
	};

	let {
		ref = $bindable(null),
		value = $bindable(""),
		activeTab = $bindable(""),
		defaultValue,
		defaultActiveTab,
		type,
		variant: variantProp,
		orientation,
		direction,
		tabPosition: tabPositionProp,
		position: positionProp,
		size = "default",
		editable = false,
		destroyOnHide = true,
		lazyload = false,
		onValueChange,
		onChange,
		onchange,
		class: className,
		children,
		...restProps
	}: Props = $props();

	// svelte-ignore state_referenced_locally
	let innerValue = $state(value || activeTab || defaultValue || defaultActiveTab || "");

	$effect(() => {
		if (value && value !== innerValue) {
			innerValue = value;
		} else if (activeTab && activeTab !== innerValue) {
			innerValue = activeTab;
		}
	});

	const resolvedPosition = $derived<TabsPosition>(tabPositionProp ?? positionProp ?? (direction === "vertical" || orientation === "vertical" ? "left" : "top"));
	const resolvedOrientation = $derived<TabsOrientation>(
		direction ?? orientation ?? (resolvedPosition === "left" || resolvedPosition === "right" ? "vertical" : "horizontal"),
	);
	const resolvedVariant = $derived(type ?? variantProp ?? "default");
	const uid = $props.id();
	const sanitizeTabKey = (key: string) => encodeURIComponent(key).replace(/%/g, "_");

	setTabsContext({
		get value() {
			return innerValue;
		},
		get variant() {
			return resolvedVariant;
		},
		get orientation() {
			return resolvedOrientation;
		},
		get tabPosition() {
			return resolvedPosition;
		},
		get size() {
			return size;
		},
		get destroyOnHide() {
			return destroyOnHide;
		},
		get lazyload() {
			return lazyload;
		},
		triggerId(tabKey) {
			return `svadmin-tab-${uid}-trigger-${sanitizeTabKey(tabKey)}`;
		},
		contentId(tabKey) {
			return `svadmin-tab-${uid}-panel-${sanitizeTabKey(tabKey)}`;
		},
		select(nextValue) {
			if (nextValue === innerValue) return;
			innerValue = nextValue;
			value = nextValue;
			activeTab = nextValue;
			onValueChange?.(nextValue);
			onChange?.(nextValue);
			onchange?.(nextValue);
		},
	});
</script>

<div
	bind:this={ref}
	data-slot="tabs"
	data-variant={resolvedVariant}
	data-orientation={resolvedOrientation}
	data-tab-position={resolvedPosition}
	data-size={size}
	data-editable={editable ? "true" : undefined}
	class={cn(
		"svadmin-tabs flex",
		resolvedPosition === "bottom"
			? "flex-col-reverse"
			: resolvedPosition === "left"
				? "flex-row items-start gap-4"
				: resolvedPosition === "right"
					? "flex-row-reverse items-start gap-4"
					: "flex-col",
		className,
	)}
	{...restProps}
>
	{@render children?.()}
</div>
