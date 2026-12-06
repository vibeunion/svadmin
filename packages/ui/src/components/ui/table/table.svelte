<script lang="ts">
	import { setContext } from "svelte";
	import type { HTMLTableAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "../../../utils.js";

	export type TableDensity = "compact" | "default" | "comfortable";

	type Props = WithElementRef<HTMLTableAttributes, HTMLTableElement> & {
		/** @deprecated Retained for compatibility; comfortable is the shared default. */
		density?: TableDensity;
	};

	let {
		ref = $bindable(null),
		density = "comfortable",
		class: className,
		children,
		...restProps
	}: Props = $props();

	setContext("svadmin-table-density", () => density);
</script>

<div data-slot="table-container" data-table-density={density} class="svadmin-table-container">
	<table bind:this={ref} data-slot="table" class={cn("svadmin-table", className)} {...restProps}>
		{@render children?.()}
	</table>
</div>
