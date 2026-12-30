<script lang="ts">
  import { svadminComponentTokenClasses } from "../../../recipes.js";
	import { getContext } from "svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLThAttributes } from "svelte/elements";
	import type { TableDensity } from "./table.svelte";

	type Props = WithElementRef<HTMLThAttributes, HTMLTableCellElement> & {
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

<th bind:this={ref} data-slot="table-head" data-sticky={sticky ? (typeof sticky === "string" ? sticky : "right") : undefined} data-density={getDensity?.() === "compact" ? "compact" : getDensity?.() === "comfortable" ? "comfortable" : "default"} class={cn("svadmin-table-head h-[var(--svadmin-table-head-h)] bg-[var(--svadmin-fill-2,var(--muted))] px-4 py-[9px] text-start align-middle text-[length:var(--svadmin-text-body)] leading-[1.5715] font-medium whitespace-nowrap text-foreground in-data-[bordered=true]:not-last:border-e in-data-[bordered=true]:not-last:border-border data-[density=compact]:h-[calc(var(--svadmin-table-head-h)-var(--svadmin-space-3))] data-[density=compact]:px-[var(--svadmin-space-2)] data-[density=compact]:py-[var(--svadmin-space-1)] data-[density=compact]:text-[length:var(--svadmin-text-caption)] [.layout-clean-flat_[data-svadmin-table-head]_&]:border-b-[var(--svadmin-border)] [.layout-clean-flat_[data-svadmin-table-head]_&]:truncate [.layout-clean-flat_[data-svadmin-table-head]_&]:tracking-normal [.layout-clean-flat_[data-svadmin-table-head]_&]:normal-case [.layout-clean-flat_[data-svadmin-table-head]_&[data-density=compact]]:h-8 [.layout-clean-flat_[data-svadmin-table-head]_&[data-density=compact]]:px-2 [.layout-clean-flat_[data-svadmin-table-head]_&[data-density=compact]]:py-1 [.layout-clean-flat_[data-svadmin-table-head]_&[data-density=compact]]:text-xs data-[sticky=left]:sticky data-[sticky=left]:start-[var(--svadmin-sticky-offset,0px)] data-[sticky=left]:z-20 data-[sticky=left]:bg-[var(--svadmin-fill-2,var(--muted))] data-[sticky=left]:shadow-[1px_0_0_var(--border)] data-[sticky=right]:sticky data-[sticky=right]:end-[var(--svadmin-sticky-offset,0px)] data-[sticky=right]:z-20 data-[sticky=right]:bg-[var(--svadmin-fill-2,var(--muted))] data-[sticky=right]:shadow-[-1px_0_0_var(--border)] [[data-scroll-start=true]_&[data-sticky=left]]:shadow-[6px_0_16px_-4px_color-mix(in_oklch,var(--foreground)_12%,transparent)] [&[data-sticky-edge=left][data-scrolled=true]]:shadow-[6px_0_16px_-4px_color-mix(in_oklch,var(--foreground)_12%,transparent)] [[data-scroll-end=true]_&[data-sticky=right]]:shadow-[-6px_0_16px_-4px_color-mix(in_oklch,var(--foreground)_12%,transparent)] [&[data-sticky-edge=right][data-scrolled=true]]:shadow-[-6px_0_16px_-4px_color-mix(in_oklch,var(--foreground)_12%,transparent)] dark:[[data-scroll-start=true]_&[data-sticky=left]]:shadow-[6px_0_16px_-4px_color-mix(in_oklch,CanvasText_32%,transparent)] dark:[&[data-sticky-edge=left][data-scrolled=true]]:shadow-[6px_0_16px_-4px_color-mix(in_oklch,CanvasText_32%,transparent)] dark:[[data-scroll-end=true]_&[data-sticky=right]]:shadow-[-6px_0_16px_-4px_color-mix(in_oklch,CanvasText_32%,transparent)] dark:[&[data-sticky-edge=right][data-scrolled=true]]:shadow-[-6px_0_16px_-4px_color-mix(in_oklch,CanvasText_32%,transparent)] [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:h-[calc(var(--svadmin-table-head-h)-0.25rem)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:h-[calc(var(--svadmin-table-head-h)+0.25rem)] [.layout-clean-flat_&]:bg-[var(--svadmin-fill-2,var(--muted))] [.layout-clean-flat_&]:text-foreground [.layout-clean-flat_&]:font-medium [[dir=rtl]_.svadmin-auto-table\\_\\_desktop[data-scroll-start=true]_&[data-sticky-edge=left]]:shadow-[-6px_0_12px_-6px_color-mix(in_oklch,var(--foreground)_18%,transparent),-1px_0_0_var(--border)]", svadminComponentTokenClasses.tableHead, className)} {...restProps}>
	{@render children?.()}
</th>
