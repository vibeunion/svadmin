<script lang="ts">
	import { AlertDialog as AlertDialogPrimitive } from "bits-ui";
	import type { WithoutChildrenOrChild } from "bits-ui";
	import AlertDialogPortal from "./alert-dialog-portal.svelte";
	import { cn } from "../../../utils.js";
	import type { ComponentProps, Snippet } from "svelte";
	import { useComponentConfig } from "../../component-config.js";
	import { buildWatermarkOverlayStyle, getWatermarkContext } from "../../watermark-context.js";

	let {
		ref = $bindable(null),
		class: className,
		portalProps,
		children,
		...restProps
	}: WithoutChildrenOrChild<AlertDialogPrimitive.ContentProps> & {
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof AlertDialogPortal>> | undefined;
		children?: Snippet;
		class?: string;
	} = $props();

	const config = useComponentConfig();
	const watermarkGetter = getWatermarkContext();
	const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));
</script>

<AlertDialogPortal {...portalProps}>
	<AlertDialogPrimitive.Overlay
		class="svadmin-alert-dialog-overlay"
	/>
	<AlertDialogPrimitive.Content
		bind:ref
		data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
		trapFocus={restProps.trapFocus ?? config.focusLock ?? true}
		class={cn(
			"svadmin-alert-dialog-content",
			className,
		)}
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
	</AlertDialogPrimitive.Content>
</AlertDialogPortal>
