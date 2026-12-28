<script lang="ts">
	import { ContextMenu as ContextMenuPrimitive } from "bits-ui";
	import type { ComponentProps, Snippet } from "svelte";
	import type { WithoutChildrenOrChild } from "bits-ui";
	import { cn } from "../../../utils.js";
	import ContextMenuPortal from "./context-menu-portal.svelte";
	import { buildWatermarkOverlayStyle, getWatermarkContext } from "../../watermark-context.js";

	let {
		ref = $bindable(null),
		class: className,
		portalProps,
		children,
		...restProps
	}: WithoutChildrenOrChild<ContextMenuPrimitive.ContentProps> & {
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof ContextMenuPortal>> | undefined;
		children?: Snippet;
		class?: string;
	} = $props();

	const watermarkGetter = getWatermarkContext();
	const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));
</script>

<ContextMenuPortal {...portalProps}>
	<ContextMenuPrimitive.Content
		bind:ref
		data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
		class={cn("svadmin-context-menu-content relative shadow-[var(--svadmin-shadow-popup,var(--svadmin-shadow-overlay,var(--shadow-overlay)))]", className)}
		{...restProps}
	>
		{@render children?.()}
		{#if watermarkOverlayStyle}
			<div
				data-svadmin-watermark
				data-svadmin-watermark-overlay="true"
				aria-hidden="true"
				class="pointer-events-none absolute inset-0 select-none"
				style={watermarkOverlayStyle}
			></div>
		{/if}
	</ContextMenuPrimitive.Content>
</ContextMenuPortal>
