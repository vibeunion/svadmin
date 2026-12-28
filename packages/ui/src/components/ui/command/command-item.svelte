<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

	import { Command as CommandPrimitive } from "bits-ui";
	import { cn } from "../../../utils.js";
	import type { Snippet } from "svelte";

	type Props = Omit<CommandPrimitive.ItemProps, "children" | "forceMount" | "onSelect"> & {
		children?: Snippet;
		alwaysRender?: boolean;
		forceMount?: boolean;
		onSelect?: (value: string) => void;
	};

	let {
		ref = $bindable(null),
		class: className,
		children,
		value = "",
		alwaysRender,
		forceMount,
		onSelect,
		...restProps
	}: Props = $props();

	function handleSelect() {
		onSelect?.(value || ref?.dataset['value'] || ref?.textContent?.trim() || "");
	}
</script>

<CommandPrimitive.Item
	bind:ref
	data-slot="command-item"
	data-cmdk-item=""
	class={cn("svadmin-command-item relative flex cursor-default items-center gap-2 rounded-[2px] px-2 py-1.5 text-sm text-foreground outline-none select-none data-[selected]:bg-accent data-[selected]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:text-[var(--svadmin-text-4)] data-[disabled]:opacity-100", className)}
	{value}
	{...definedOptions({ "forceMount": alwaysRender ?? forceMount })}
	onSelect={handleSelect}
	{...restProps}
>
	{@render children?.()}
</CommandPrimitive.Item>
