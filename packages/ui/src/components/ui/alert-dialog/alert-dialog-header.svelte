<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "../../../utils.js";

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> & { children?: Snippet } = $props();
</script>

<div class={cn("flex min-h-12 flex-col justify-center gap-1 border-b border-border px-5 py-3 sm:text-start", className)} {...restProps}>
	{@render children?.()}
</div>
