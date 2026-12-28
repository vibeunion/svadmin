<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>>;

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: Props = $props();
</script>

<div
	bind:this={ref}
	data-slot="sheet-header"
	class={cn("svadmin-sheet-header flex min-h-12 shrink-0 flex-col justify-center gap-1 border-b border-border px-4", className)}
	{...restProps}
>
	{@render children?.()}
</div>
