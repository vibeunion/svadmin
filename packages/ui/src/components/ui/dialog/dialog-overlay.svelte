<script lang="ts">
	import { Dialog as DialogPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DialogPrimitive.OverlayProps = $props();
</script>

<DialogPrimitive.Overlay
	bind:ref
	data-slot="dialog-overlay"
	class={cn("svadmin-dialog-overlay fixed inset-0 z-[var(--svadmin-z-index-base,1000)] isolate backdrop-blur-none bg-[var(--svadmin-mask,color-mix(in_srgb,var(--foreground)_60%,transparent))] animate-[svadmin-overlay-enter_var(--svadmin-duration-2,150ms)_var(--svadmin-easing-standard,ease)]", className)}
	{...restProps}
/>
