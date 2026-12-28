<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLParagraphElement>> = $props();
</script>

<p
	bind:this={ref}
	data-slot="card-description"
	class={cn("svadmin-card-description text-sm text-muted-foreground [.layout-clean-flat_[data-svadmin-main]_&]:max-w-full [.layout-clean-flat_[data-svadmin-main]_&]:[overflow-wrap:anywhere]", className)}
	{...restProps}
>
	{@render children?.()}
</p>
