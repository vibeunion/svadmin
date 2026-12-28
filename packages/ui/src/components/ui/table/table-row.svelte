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
	class={cn("svadmin-table-row transition-colors hover:bg-[var(--svadmin-fill-1,var(--background))] hover:[&_.svadmin-table-cell]:bg-[var(--svadmin-fill-1,var(--background))] hover:[&_.svadmin-table-cell[data-sticky]]:bg-[var(--svadmin-fill-1,var(--muted))] data-[state=selected]:[&_.svadmin-table-cell[data-sticky]]:bg-accent", className)}
	{...restProps}
>
	{@render children?.()}
</tr>
