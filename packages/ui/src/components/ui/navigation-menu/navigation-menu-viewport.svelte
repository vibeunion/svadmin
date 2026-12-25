<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.ViewportProps = $props();
</script>

<div class="svadmin-navigation-viewport-wrapper absolute start-0 top-full flex justify-center">
	<NavigationMenuPrimitive.Viewport
		bind:ref
		data-slot="navigation-menu-viewport"
		class={cn(
			"svadmin-navigation-viewport relative mt-1.5 w-full overflow-hidden rounded-[var(--border-radius-medium,var(--radius))] border border-border bg-popover text-popover-foreground shadow-[var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay))] transition-[width,height] duration-200 ease-out",
			className
		)}
		{...restProps}
	/>
</div>
