<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";
	import { getTabsContext } from "./tabs-context.svelte.js";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		value: string;
		active?: boolean;
		destroyOnHide?: boolean;
		lazyload?: boolean;
	};

	let {
		ref = $bindable(null),
		value,
		active,
		destroyOnHide: destroyProp,
		lazyload: lazyProp,
		class: className,
		children,
		...restProps
	}: Props = $props();

	const tabs = getTabsContext();
	const isActive = $derived(active ?? tabs.value === value);
	const shouldDestroy = $derived(destroyProp ?? tabs.destroyOnHide ?? true);
	const isLazy = $derived(lazyProp ?? tabs.lazyload ?? false);
	const resolvedId = $derived(typeof restProps.id === "string" && restProps.id ? restProps.id : tabs.contentId(value));
	const labelledById = $derived(tabs.triggerId(value));
	let hasActivated = $state(false);
	$effect.pre(() => {
		if (isActive) hasActivated = true;
	});
	const shouldMount = $derived(shouldDestroy ? isActive : (!isLazy || hasActivated || isActive));
</script>

{#if shouldMount}
	<div
		bind:this={ref}
		id={resolvedId}
		aria-labelledby={labelledById}
		data-slot="tabs-content"
		role="tabpanel"
		hidden={!isActive ? true : undefined}
		style={!isActive ? "display: none;" : undefined}
		class={cn("svadmin-tabs-content", tabs?.classNames?.content, className)}
		{...restProps}
	>
		{@render children?.()}
	</div>
{/if}
