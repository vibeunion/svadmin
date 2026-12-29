<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLTableRowElement>> = $props();
</script>

<tr
	bind:this={ref}
	data-slot="table-row"
	class={cn("svadmin-table-row dark:[[data-stripe=true]_&:nth-child(even):not([data-state=selected]):not(:hover)_[data-slot=table-cell]]:bg-[var(--color-bg-3,var(--muted))] print:shadow-none print:break-inside-avoid transition-colors hover:bg-[var(--svadmin-fill-1,var(--background))] hover:[&_.svadmin-table-cell]:bg-[var(--svadmin-fill-1,var(--background))] hover:[&_.svadmin-table-cell[data-sticky]]:bg-[var(--svadmin-fill-1,var(--muted))] data-[state=selected]:[&_.svadmin-table-cell[data-sticky]]:bg-accent [.layout-clean-flat_[data-stripe=true]_&:nth-child(even)_[data-slot=table-cell]]:bg-[var(--svadmin-fill-1,var(--background))] [.layout-clean-flat_&:hover_[data-slot=table-cell]]:bg-[var(--svadmin-fill-1,var(--muted))] [.layout-clean-flat[data-theme=default]_&:hover_[data-slot=table-cell]]:bg-[var(--svadmin-fill-1,var(--background))] [.layout-clean-flat_&[data-state=selected]_[data-slot=table-cell]]:bg-accent [.layout-clean-flat_&[data-state=selected]_[data-slot=table-cell]]:text-foreground [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:h-[calc(var(--svadmin-row-h)-0.25rem)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:h-[calc(var(--svadmin-row-h)+0.375rem)]", className)}
	{...restProps}
>
	{@render children?.()}
</tr>
