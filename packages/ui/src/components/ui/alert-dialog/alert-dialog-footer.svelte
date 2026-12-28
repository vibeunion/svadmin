<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "../../../utils.js";

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> & { children?: Snippet } = $props();
</script>

<div class={cn("svadmin-alert-dialog-footer flex flex-row items-center justify-end gap-2 border-t border-border px-5 py-4", className)} {...restProps}>
	{@render children?.()}
</div>
