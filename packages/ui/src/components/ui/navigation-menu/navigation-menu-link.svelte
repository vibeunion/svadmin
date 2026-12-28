<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: NavigationMenuPrimitive.LinkProps = $props();
</script>

<NavigationMenuPrimitive.Link
	bind:ref
	data-slot="navigation-menu-link"
	class={cn(
		"svadmin-navigation-link inline-flex h-[var(--svadmin-control-h)] w-max cursor-pointer items-center justify-center gap-1 rounded-md border-0 bg-transparent px-4 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus:bg-muted focus:text-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] disabled:pointer-events-none disabled:text-[var(--svadmin-text-4)] disabled:opacity-100",
		className
	)}
	{...restProps}
/>
