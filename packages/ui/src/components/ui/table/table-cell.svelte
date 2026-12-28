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
	class={cn("svadmin-table-cell align-middle whitespace-nowrap leading-[1.5715] in-data-[bordered=true]:not-last:border-e in-data-[bordered=true]:not-last:border-border data-[density=compact]:h-[calc(var(--svadmin-row-h)-var(--svadmin-space-4))] data-[density=compact]:px-[var(--svadmin-space-2)] data-[density=compact]:py-[var(--svadmin-space-1)] data-[density=compact]:text-[length:var(--svadmin-text-caption)] [.layout-clean-flat_[data-svadmin-table-row]_&[data-density=compact]]:h-8 [.layout-clean-flat_[data-svadmin-table-row]_&[data-density=compact]]:px-2 [.layout-clean-flat_[data-svadmin-table-row]_&[data-density=compact]]:py-1 [.layout-clean-flat_[data-svadmin-table-row]_&[data-density=compact]]:text-xs [.layout-clean-flat_[data-svadmin-table-row]:last-child_&]:border-b-transparent data-[sticky=right]:sticky data-[sticky=right]:z-10 data-[sticky=right]:bg-card data-[sticky=right]:end-[var(--svadmin-sticky-offset,0px)] data-[sticky=right]:shadow-none data-[sticky=left]:sticky data-[sticky=left]:z-10 data-[sticky=left]:bg-card data-[sticky=left]:start-[var(--svadmin-sticky-offset,0px)] data-[sticky=left]:shadow-none [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:h-[calc(var(--svadmin-row-h)-0.25rem)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:h-[calc(var(--svadmin-row-h)+0.375rem)] [.layout-clean-flat_[data-slot=table-row]_&]:border-b [.layout-clean-flat_[data-slot=table-row]_&]:border-border [.layout-clean-flat_[data-slot=table-row]_&]:bg-card [.layout-clean-flat_[data-slot=table-row]_&]:text-foreground [[dir=rtl]_.svadmin-auto-table\\_\\_desktop[data-scroll-start=true]_&[data-sticky-edge=left]]:shadow-[-6px_0_12px_-6px_color-mix(in_oklch,var(--foreground)_18%,transparent),-1px_0_0_var(--border)]", className)}
	{...restProps}
>
	{@render children?.()}
</td>
