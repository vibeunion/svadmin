<script lang="ts">
	import { getContext } from "svelte";
	import { cn } from "../../../utils.js";
	import { joinInlineStyles, type ResolvedSemanticAnatomy, type SemanticSlotsFor } from "../../../semantic-anatomy.js";

	let { class: className, style: styleProp }: { class?: string; style?: string } = $props();
	const getAnatomy = getContext<(() => ResolvedSemanticAnatomy<SemanticSlotsFor<"Dropdown">>) | undefined>("svadmin-dropdown-anatomy");
	const anatomy = $derived(getAnatomy?.());
</script>

<div
	data-slot="dropdown-menu-separator"
	class={cn("svadmin-dropdown-separator -mx-1 my-1 h-px bg-border", anatomy?.classes.separator, className)}
	style={joinInlineStyles(styleProp, anatomy?.styles.separator)}
></div>
