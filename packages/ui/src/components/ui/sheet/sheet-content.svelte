<script lang="ts">
	import { getContext, onDestroy } from "svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { sheetRecipe } from "../../../recipes.js";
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
	const setSheetZIndex = getContext<((next: number | undefined) => void) | undefined>(Symbol.for("svadmin-sheet-zindex"));
	$effect(() => {
		sheetContext?.setMaskClosable(maskClosable);
	});
	$effect(() => {
		setSheetZIndex?.(zIndex);
	});
	onDestroy(() => {
		sheetContext?.setMaskClosable(undefined);
		setSheetZIndex?.(undefined);
	});
</script>

<div
	bind:this={ref}
	data-slot="sheet-content"
	data-mask-closable={(maskClosable ?? true) ? "true" : "false"}
	class={cn(sheetRecipe().content, className)}
	{...restProps}
>
	{@render children?.()}
</div>
