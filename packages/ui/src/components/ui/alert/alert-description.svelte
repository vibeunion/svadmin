<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>>;

	let { ref = $bindable(null), class: className, children, ...restProps }: Props = $props();
</script>

<div
	bind:this={ref}
	data-slot="alert-description"
	class={cn("svadmin-alert-description col-start-2 text-sm leading-[1.5715] text-foreground [&_p]:leading-[1.5715]", className)}
	{...restProps}
>
	{@render children?.()}
</div>
