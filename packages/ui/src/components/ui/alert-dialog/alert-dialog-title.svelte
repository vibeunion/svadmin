<script lang="ts">
	import { AlertDialog as AlertDialogPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: AlertDialogPrimitive.TitleProps & { class?: string } = $props();
</script>

<AlertDialogPrimitive.Title
	bind:ref
	class={cn("text-[length:var(--svadmin-text-section)] leading-6 font-medium text-foreground", className)}
	{...restProps}
/>
