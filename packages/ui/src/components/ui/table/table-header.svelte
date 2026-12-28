<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLTableSectionElement>> = $props();
</script>

<thead
	bind:this={ref}
	data-slot="table-header"
	class={cn("svadmin-table-header [.layout-clean-flat_&[data-svadmin-table-head]]:bg-[var(--svadmin-surface-muted)]", className)}
	{...restProps}
>
	{@render children?.()}
</thead>
