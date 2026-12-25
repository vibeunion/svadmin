<script lang="ts">
	import { Command as CommandPrimitive } from "bits-ui";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { useComponentConfig } from "../../component-config.js";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		value = $bindable(""),
		classNames,
		styles,
		style,
		class: className,
		children,
		...restProps
	}: CommandPrimitive.RootProps & {
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Command">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Command">> | undefined;
	} = $props();

	const config = useComponentConfig();
	const slotMap = $derived(
		resolveSemanticAnatomy({
			component: "Command",
			props: { value },
			baseStyles: { root: typeof style === "string" ? style : undefined },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);
</script>

<CommandPrimitive.Root
	bind:ref
	bind:value
	data-slot="command"
	data-cmdk-root=""
	class={cn("svadmin-command flex size-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground", slotMap.classes.root, className)}
	style={slotMap.styles.root}
	{...restProps}
>
	{@render children?.()}
</CommandPrimitive.Root>
