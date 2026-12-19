<script lang="ts">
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
	class={cn("svadmin-dropdown-item", anatomy?.classes.item, className)}
	style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, anatomy?.styles.item)}
	{...restProps}
>
	{@render children?.()}
</button>
