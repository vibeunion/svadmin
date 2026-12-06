<script lang="ts">
	import type { Snippet } from "svelte";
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
	const size = $derived(sizeProp ?? tabs?.size ?? "default");
</script>

<div
	class={cn(
		"svadmin-tabs-bar flex items-center gap-2",
		orientation === "vertical" && "flex-col items-stretch",
		extra && "justify-between",
	)}
>
	<div
		bind:this={ref}
		data-slot="tabs-list"
		class={cn(
			"svadmin-tabs-list",
			(scrollable || overflow === "scroll") && "svadmin-tabs-list--scroll",
			justify && "flex-1 [&>*]:flex-1",
			orientation === "vertical" && "flex-col items-stretch",
			className,
		)}
		role="tablist"
		aria-orientation={orientation}
		data-variant={variant}
		data-orientation={orientation}
		data-size={size}
		data-justify={justify ? "true" : undefined}
		data-overflow={overflow}
		{...restProps}
	>
		{@render children?.()}
	</div>
	{#if extra}
		<div class="svadmin-tabs-extra shrink-0" data-slot="tabs-extra">
			{@render extra()}
		</div>
	{/if}
</div>
