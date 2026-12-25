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
	data-slot="card-footer"
	class={cn("svadmin-card-footer flex items-center rounded-b-lg bg-muted/50 p-4 in-data-[size=sm]:p-3", className)}
	{...restProps}
>
	{@render children?.()}
</div>
