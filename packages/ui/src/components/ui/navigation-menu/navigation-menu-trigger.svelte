<script lang="ts">
	import { NavigationMenu as NavigationMenuPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";
	import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: NavigationMenuPrimitive.TriggerProps = $props();
</script>

<NavigationMenuPrimitive.Trigger
	bind:ref
	data-slot="navigation-menu-trigger"
	class={cn(
		"svadmin-navigation-trigger group/nav-trigger inline-flex h-[var(--svadmin-control-h)] w-max cursor-pointer items-center justify-center gap-1 rounded-md border-0 bg-transparent px-4 py-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus:bg-muted focus:text-foreground disabled:pointer-events-none disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 data-[state=open]:bg-muted data-[state=open]:text-foreground",
		className
	)}
	{...restProps}
>
	{@render children?.()}
	<ChevronDownIcon
		class="svadmin-navigation-trigger-icon ms-1 size-3 transition-transform duration-150 group-data-[state=open]/nav-trigger:rotate-180"
		aria-hidden="true"
	/>
</NavigationMenuPrimitive.Trigger>
