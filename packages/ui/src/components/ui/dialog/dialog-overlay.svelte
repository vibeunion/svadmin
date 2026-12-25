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
	class={cn("svadmin-dialog-overlay fixed inset-0 z-[var(--svadmin-z-index-base,1000)] isolate backdrop-blur-none", className)}
	{...restProps}
/>
