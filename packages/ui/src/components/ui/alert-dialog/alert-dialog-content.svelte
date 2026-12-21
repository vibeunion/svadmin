<script lang="ts">
	import { AlertDialog as AlertDialogPrimitive } from "bits-ui";
	import type { WithoutChildrenOrChild } from "bits-ui";
	import AlertDialogPortal from "./alert-dialog-portal.svelte";
	import { cn } from "../../../utils.js";
	import type { ComponentProps, Snippet } from "svelte";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { useComponentConfig } from "../../component-config.js";
	import { buildWatermarkOverlayStyle, getWatermarkContext } from "../../watermark-context.js";

	let {
		ref = $bindable(null),
		classNames,
		styles,
		style,
		class: className,
		portalProps,
		children,
		...restProps
	}: WithoutChildrenOrChild<AlertDialogPrimitive.ContentProps> & {
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof AlertDialogPortal>> | undefined;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"AlertDialog">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"AlertDialog">> | undefined;
		children?: Snippet;
		class?: string;
	} = $props();

	const config = useComponentConfig();
	const watermarkGetter = getWatermarkContext();
	const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));
	const slotMap = $derived(
		resolveSemanticAnatomy({
			component: "AlertDialog",
			props: { hasWatermark: Boolean(watermarkOverlayStyle) },
			baseStyles: { content: typeof style === "string" ? style : undefined },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);
</script>

<AlertDialogPortal {...portalProps}>
	<AlertDialogPrimitive.Overlay
		class={cn("svadmin-alert-dialog-overlay", slotMap.classes.overlay)}
		style={slotMap.styles.overlay}
	/>
	<AlertDialogPrimitive.Content
		bind:ref
		data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
		trapFocus={restProps.trapFocus ?? config.focusLock ?? true}
		class={cn(
			"svadmin-alert-dialog-content",
			slotMap.classes.content,
			className,
		)}
		style={slotMap.styles.content}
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
