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
	class={cn("svadmin-alert-dialog-overlay fixed inset-0 z-[var(--svadmin-z-index-base,1000)] isolate backdrop-blur-none bg-[var(--svadmin-mask,color-mix(in_srgb,var(--foreground)_60%,transparent))] animate-[svadmin-overlay-enter_var(--svadmin-duration-2,150ms)_var(--svadmin-easing-standard,ease)]", className)}
	{...restProps}
/>
