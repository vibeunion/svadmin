<script lang="ts">
  import { svadminComponentTokenClasses } from "../../../recipes.js";
	import { getContext } from "svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { joinInlineStyles, type ResolvedSemanticAnatomy, type SemanticSlotsFor } from "../../../semantic-anatomy.js";
	import type { HTMLButtonAttributes } from "svelte/elements";

	type Props = WithElementRef<HTMLButtonAttributes, HTMLButtonElement> & {
		inset?: boolean;
		destructive?: boolean;
	};

	let {
		ref = $bindable(null),
		inset = false,
		destructive = false,
		class: className,
		style: styleProp,
		children,
		...restProps
	}: Props = $props();
	const getAnatomy = getContext<(() => ResolvedSemanticAnatomy<SemanticSlotsFor<"Dropdown">>) | undefined>("svadmin-dropdown-anatomy");
	const anatomy = $derived(getAnatomy?.());
</script>

<button
	bind:this={ref}
	type="button"
	role="menuitem"
	data-slot="dropdown-menu-item"
	data-variant={destructive ? "destructive" : "default"}
	data-inset={inset ? "true" : undefined}
	class={cn(svadminComponentTokenClasses.dropdownItem, "svadmin-dropdown-item relative flex min-h-9 w-full cursor-pointer select-none items-center gap-2 rounded-none border-0 bg-transparent px-3 text-start text-[length:var(--svadmin-text-body)] leading-9 text-foreground outline-none transition-colors duration-100 hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground focus:bg-[var(--svadmin-fill-2,var(--muted))] focus:text-foreground [.layout-clean-flat[data-theme=default]_&]:ease-linear [.layout-clean-flat[data-theme=default]_&]:hover:bg-muted [.layout-clean-flat[data-theme=default]_&]:hover:text-foreground [.layout-clean-flat[data-theme=default]_&]:focus:bg-muted [.layout-clean-flat[data-theme=default]_&]:focus:text-foreground [:is(.svadmin-compact-density,[data-svadmin-density=compact])_&]:min-h-[var(--svadmin-control-h-sm)] [:is(.svadmin-comfortable-density,[data-svadmin-density=comfortable])_&]:min-h-[calc(var(--svadmin-control-h)+0.25rem)] data-[inset=true]:ps-8 data-[selected=true]:bg-transparent data-[selected=true]:font-medium data-[selected=true]:text-foreground data-[variant=destructive]:text-destructive data-[variant=destructive]:hover:bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] data-[variant=destructive]:focus:bg-[color-mix(in_srgb,var(--destructive)_10%,transparent)] disabled:data-[disabled]:pointer-events-none disabled:data-[disabled]:text-[var(--svadmin-text-4)] disabled:data-[disabled]:opacity-100 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)]", anatomy?.classes.item, className)}
	style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, anatomy?.styles.item)}
	{...restProps}
>
	{@render children?.()}
</button>
