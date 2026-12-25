<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="card-title"
	class={cn(
		"svadmin-card-title text-[length:var(--svadmin-text-section)] leading-[1.5] font-medium tracking-normal text-card-foreground in-data-[size=sm]:text-sm",
		className,
	)}
	{...restProps}
>
	{@render children?.()}
</div>
