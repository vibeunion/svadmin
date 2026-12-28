<script lang="ts">
	import { Command as CommandPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		value = $bindable(""),
		class: className,
		...restProps
	}: CommandPrimitive.InputProps = $props();
</script>

<CommandPrimitive.Input
	bind:ref
	bind:value
	data-slot="command-input"
	data-cmdk-input=""
	class={cn("svadmin-command-input w-full border-0 bg-transparent text-sm text-inherit outline-none", className)}
	{...restProps}
/>
