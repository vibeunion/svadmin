<script lang="ts">
	import { Separator as SeparatorPrimitive } from "bits-ui";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { useComponentConfig } from "../../component-config.js";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		classNames,
		styles,
		style,
		class: className,
		"data-slot": dataSlot = "separator",
		...restProps
	}: SeparatorPrimitive.RootProps & {
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Separator">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Separator">> | undefined;
	} = $props();

	const config = useComponentConfig();
	const slotMap = $derived(
		resolveSemanticAnatomy({
			component: "Separator",
			props: { orientation: restProps.orientation ?? "horizontal" },
			baseStyles: { root: typeof style === "string" ? style : undefined },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);
</script>

<SeparatorPrimitive.Root
	bind:ref
	data-slot={dataSlot}
	class={cn("svadmin-separator", slotMap.classes.root, className)}
	style={slotMap.styles.root}
	{...restProps}
/>
