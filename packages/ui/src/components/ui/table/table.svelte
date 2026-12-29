<script lang="ts">
	import { setContext } from "svelte";
	import type { HTMLTableAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "../../../utils.js";

	export type TableDensity = "compact" | "default" | "comfortable";

	type Props = WithElementRef<HTMLTableAttributes, HTMLTableElement> & {
		/** @deprecated Retained for compatibility; comfortable is the shared default. */
		density?: TableDensity;
		containerClass?: string | undefined;
		containerStyle?: string | undefined;
		oncontainerscroll?: ((event: Event) => void) | undefined;
	};

	let {
		ref = $bindable(null),
		density = "comfortable",
		containerClass,
		containerStyle,
		oncontainerscroll,
		class: className,
		children,
		...restProps
	}: Props = $props();

	setContext("svadmin-table-density", () => density);
</script>

<div
	data-slot="table-container"
	data-table-density={density}
	class={cn("svadmin-table-container [&_thead]:print:table-header-group print:overflow-visible print:max-h-none print:h-auto overscroll-x-contain [-webkit-overflow-scrolling:touch] relative w-full overflow-x-auto", containerClass)}
	style={containerStyle}
	onscroll={oncontainerscroll}
>
	<table bind:this={ref} data-slot="table" class={cn("svadmin-table w-full caption-bottom text-sm", className)} {...restProps}>
		{@render children?.()}
	</table>
</div>
