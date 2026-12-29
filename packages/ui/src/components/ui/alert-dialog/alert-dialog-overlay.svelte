<script lang="ts">
	import { AlertDialog as AlertDialogPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: AlertDialogPrimitive.OverlayProps & { class?: string } = $props();
</script>

<AlertDialogPrimitive.Overlay
	bind:ref
	class={cn("svadmin-alert-dialog-overlay fixed inset-0 z-[var(--svadmin-z-index-base,1000)] isolate backdrop-blur-none in-data-[svadmin-overlay-blur=on]:backdrop-blur-[4px] bg-[var(--svadmin-mask,color-mix(in_srgb,var(--foreground)_60%,transparent))] animate-sv-overlay-enter", className)}
	{...restProps}
/>
