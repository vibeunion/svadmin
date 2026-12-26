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
	data-slot="sheet-footer"
	class={cn("svadmin-sheet-footer mt-auto flex shrink-0 flex-row items-center justify-end gap-2 border-t border-border p-4 pb-[max(16px,env(safe-area-inset-bottom,0px))]", className)}
	{...restProps}
>
	{@render children?.()}
</div>
