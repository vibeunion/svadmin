<script lang="ts" generics="Payload = never">
  import { definedOptions } from '@svadmin/core/options';

	import { Tooltip as TooltipPrimitive } from "bits-ui";
	import { onDestroy } from "svelte";
	import TooltipProvider from "./tooltip-provider.svelte";
	import { useComponentConfig } from "../../component-config.js";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import {
		getTooltipTetherBridge,
		TooltipLayerContext,
		setTooltipLayerContext,
	} from "./tooltip-context.svelte.js";

	const uid = $props.id();
	let {
		open = $bindable(false),
		defaultOpen,
		triggerId = $bindable<string | null>(null),
		disableHoverableContent,
		onOpenChange,
		onOpenChangeComplete,
		tether,
		classNames,
		styles: slotStyles,
		...restProps
	}: TooltipPrimitive.RootProps<Payload> & {
		defaultOpen?: boolean;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Tooltip">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Tooltip">> | undefined;
	} = $props();
	const config = useComponentConfig();
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: "Tooltip",
			props: { open },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);
	let observedInitialOpen = false;

	let initialSync = false;
	$effect.pre(() => {
		if (!initialSync) {
			initialSync = true;
			if (defaultOpen !== undefined && !open) {
				open = defaultOpen;
			}
		}
	});

	function setOpen(value: boolean) {
		if (open === value) return;
		open = value;
		onOpenChange?.(value);
	}

	const tooltipLayer = new TooltipLayerContext(
		`tooltip-${uid}`,
		() => open,
		setOpen,
		() => disableHoverableContent ?? false,
		() => triggerId,
		(activeTriggerId) =>
			tether ? getTooltipTetherBridge(tether).getTrigger(activeTriggerId) : null,
		() => onOpenChangeComplete
	);
	tooltipLayer.readAnatomy = () => anatomy;
	setTooltipLayerContext(tooltipLayer);

	$effect(() => {
		const currentTether = tether;
		if (!currentTether) return;
		return getTooltipTetherBridge(currentTether).registerLayer(tooltipLayer);
	});

	$effect(() => {
		const currentOpen = open;
		if (!observedInitialOpen) {
			observedInitialOpen = true;
			return;
		}
		tooltipLayer.transitionPresence(currentOpen);
	});

	onDestroy(() => {
		tooltipLayer.destroy();
	});
</script>

<TooltipProvider>
	<TooltipPrimitive.Root
		bind:open
		bind:triggerId
		{...definedOptions({ "disableHoverableContent": disableHoverableContent })}
		{...definedOptions({ "onOpenChange": onOpenChange })}
		{tether}
		{...restProps}
	/>
</TooltipProvider>
