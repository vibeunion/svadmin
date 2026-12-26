<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="card-header"
	class={cn(
		"grid min-h-[46px] auto-rows-min grid-cols-1 items-center gap-1 px-4 in-data-[size=sm]:px-3 has-[[data-slot=card-action]]:grid-cols-[1fr_auto] has-[[data-slot=card-description]]:grid-rows-[auto_auto] has-[+.svadmin-card-content]:pb-4 [.svadmin-card:not([data-bordered=false])_&:has(+.svadmin-card-content)]:border-b [.svadmin-card:not([data-bordered=false])_&:has(+.svadmin-card-content)]:border-border",
		className,
	)}
	{...restProps}
>
	{@render children?.()}
</div>
