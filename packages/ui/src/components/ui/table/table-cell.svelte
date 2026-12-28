<script lang="ts">
	import { getContext } from "svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLTdAttributes } from "svelte/elements";
	import type { TableDensity } from "./table.svelte";

	type Props = WithElementRef<HTMLTdAttributes, HTMLTableCellElement> & {
		sticky?: "left" | "right" | boolean;
	};

	let {
		ref = $bindable(null),
		sticky = false,
		class: className,
		children,
		...restProps
	}: Props = $props();

	const getDensity = getContext<() => TableDensity>("svadmin-table-density");
</script>

<td
	bind:this={ref}
	data-slot="table-cell"
	data-sticky={sticky ? (typeof sticky === "string" ? sticky : "right") : undefined}
	data-density={getDensity?.() === "compact" ? "compact" : getDensity?.() === "comfortable" ? "comfortable" : "default"}
	class={cn("svadmin-table-cell align-middle whitespace-nowrap leading-[1.5715] in-data-[bordered=true]:not-last:border-e in-data-[bordered=true]:not-last:border-border data-[density=compact]:h-[calc(var(--svadmin-row-h)-var(--svadmin-space-4))] data-[density=compact]:px-[var(--svadmin-space-2)] data-[density=compact]:py-[var(--svadmin-space-1)] data-[density=compact]:text-[length:var(--svadmin-text-caption)] data-[sticky=right]:sticky data-[sticky=right]:z-10 data-[sticky=right]:bg-card data-[sticky=right]:end-[var(--svadmin-sticky-offset,0px)] data-[sticky=right]:shadow-none data-[sticky=left]:sticky data-[sticky=left]:z-10 data-[sticky=left]:bg-card data-[sticky=left]:start-[var(--svadmin-sticky-offset,0px)] data-[sticky=left]:shadow-none", className)}
	{...restProps}
>
	{@render children?.()}
</td>
