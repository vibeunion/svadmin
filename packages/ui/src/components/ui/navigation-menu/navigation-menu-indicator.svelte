<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.IndicatorProps = $props();
</script>

<NavigationMenuPrimitive.Indicator
	bind:ref
	data-slot="navigation-menu-indicator"
	class={cn("svadmin-navigation-indicator top-full z-[1] flex h-1.5 items-end justify-center overflow-hidden", className)}
	{...restProps}
>
	<div class="svadmin-navigation-indicator-arrow relative top-[60%] size-2 rotate-45 rounded-tl-[2px] bg-border shadow-xs"></div>
</NavigationMenuPrimitive.Indicator>
