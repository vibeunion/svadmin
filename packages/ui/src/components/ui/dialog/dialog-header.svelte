<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
	bind:this={ref}
	data-slot="dialog-header"
	class={cn("[text-align:var(--svadmin-modal-header-align,start)] flex min-h-12 shrink-0 flex-col justify-center gap-1 border-b border-border px-5 py-3 [text-align:var(--svadmin-modal-header-align,start)]", className)}
	{...restProps}
>
	{@render children?.()}
</div>
