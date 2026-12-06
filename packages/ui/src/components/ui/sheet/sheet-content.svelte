<script lang="ts">
	import { onDestroy } from "svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { useOptionalSheetContext } from "./sheet-context.js";
	import type { HTMLAttributes } from "svelte/elements";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		zIndex?: number;
		maskClosable?: boolean;
	};

	let {
		ref = $bindable(null),
		zIndex,
		maskClosable,
		class: className,
		children,
		...restProps
	}: Props = $props();

	const sheetContext = useOptionalSheetContext();
	$effect(() => {
		sheetContext?.setMaskClosable(maskClosable);
	});
	onDestroy(() => {
		sheetContext?.setMaskClosable(undefined);
	});
</script>

<div
	bind:this={ref}
	data-slot="sheet-content"
	data-mask-closable={(maskClosable ?? true) ? "true" : "false"}
	style={zIndex !== undefined ? `z-index:${zIndex};` : undefined}
	class={cn("svadmin-sheet-content", className)}
	{...restProps}
>
	{@render children?.()}
</div>
