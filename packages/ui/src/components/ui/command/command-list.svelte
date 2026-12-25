<script lang="ts">
	import { Command as CommandPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		"aria-label": ariaLabel = "Suggestions…",
		...restProps
	}: CommandPrimitive.ListProps = $props();
</script>

<CommandPrimitive.List
	bind:ref
	data-slot="command-list"
	data-cmdk-list=""
	class={cn("svadmin-command-list max-h-72 overflow-x-hidden overflow-y-auto", className)}
	aria-label={ariaLabel}
	{...restProps}
/>
