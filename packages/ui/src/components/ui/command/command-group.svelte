<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

	import { Command as CommandPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		heading,
		value,
		alwaysRender,
		forceMount,
		...restProps
	}: CommandPrimitive.GroupProps & {
		heading?: string;
		alwaysRender?: boolean;
	} = $props();
</script>

<CommandPrimitive.Group
	bind:ref
	data-slot="command-group"
	data-cmdk-group=""
	class={cn("svadmin-command-group overflow-hidden p-1 text-foreground", className)}
	{...definedOptions({ "value": value ?? heading })}
	{...definedOptions({ "forceMount": alwaysRender ?? forceMount })}
	{...restProps}
>
	{#if heading}
		<CommandPrimitive.GroupHeading
			data-slot="command-group-heading"
			data-cmdk-group-heading=""
			class="svadmin-command-heading px-2 py-1.5 text-xs font-medium text-muted-foreground [.layout-clean-flat_&]:tracking-normal [.layout-clean-flat_&]:normal-case"
		>
			{heading}
		</CommandPrimitive.GroupHeading>
	{/if}
	<CommandPrimitive.GroupItems data-slot="command-group-items" data-cmdk-group-items="">
		{@render children?.()}
	</CommandPrimitive.GroupItems>
</CommandPrimitive.Group>
