<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLButtonAttributes } from "svelte/elements";

	type Props = WithElementRef<HTMLButtonAttributes, HTMLButtonElement> & {
		checked?: boolean;
		onCheckedChange?: (checked: boolean) => void;
	};

	let {
		ref = $bindable(null),
		class: className,
		checked = false,
		onCheckedChange,
		children,
		...restProps
	}: Props = $props();

	function handleClick() {
		const next = !checked;
		onCheckedChange?.(next);
	}
</script>

<button
	bind:this={ref}
	role="menuitemcheckbox"
	aria-checked={checked}
	data-slot="dropdown-menu-checkbox-item"
	class={cn(
		"relative flex min-h-9 w-full cursor-default items-center gap-2 rounded-[2px] border-0 bg-transparent py-1.5 ps-8 pe-2 text-start text-sm leading-[1.5715] text-foreground transition-colors outline-none select-none hover:bg-(--svadmin-fill-2,var(--muted)) hover:text-foreground focus:bg-(--svadmin-fill-2,var(--muted)) focus:text-foreground disabled:pointer-events-none disabled:text-(--svadmin-text-4) data-[disabled]:pointer-events-none data-[disabled]:text-(--svadmin-text-4) data-[selected=true]:bg-transparent data-[selected=true]:font-medium [&_svg]:size-4 [&_svg]:shrink-0",
		className,
	)}
	onclick={handleClick}
	{...restProps}
>
	<span class="pointer-events-none absolute start-2 flex size-3.5 items-center justify-center [&_svg]:size-4">
		{#if checked}
			<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
		{/if}
	</span>
	{@render children?.()}
</button>
