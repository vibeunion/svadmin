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
	import {
		acquireBodyScrollLock,
		isTopmostOverlayLayer,
		markSuppressedLowerEscape,
		pushOverlayEscapeLayer,
		subscribeOverlayEscapeLayers,
	} from "../../scroll-lock.js";

	let {
		ref = $bindable(null),
		classNames,
		styles,
		style,
		class: className,
		portalProps,
		preventScroll: preventScrollProp = undefined,
		escapeKeydownBehavior: escapeKeydownBehaviorProp = undefined,
		onEscapeKeydown: userOnEscapeKeydown = undefined,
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

	let overlayStackTick = $state(0);
	const alertDialogLayerToken = Symbol("svadmin-alert-dialog-layer");
	const effectivePreventScroll = $derived(preventScrollProp ?? true);
	const isAlertDialogTopmost = $derived.by(() => {
		void overlayStackTick;
		return isTopmostOverlayLayer(alertDialogLayerToken);
	});

	$effect(() => {
		return subscribeOverlayEscapeLayers(() => {
			overlayStackTick += 1;
		});
	});

	function trackOpen(_node: HTMLElement, isOpen: boolean) {
		let releaseScrollLock: (() => void) | null = null;
		let releaseEscapeLayer: (() => void) | null = null;

		const syncLocks = (active: boolean) => {
			if (active) {
				if (effectivePreventScroll && !releaseScrollLock) {
					releaseScrollLock = acquireBodyScrollLock();
				}
				if (!releaseEscapeLayer) {
					releaseEscapeLayer = pushOverlayEscapeLayer(alertDialogLayerToken);
				}
			} else {
				releaseScrollLock?.();
				releaseScrollLock = null;
				releaseEscapeLayer?.();
				releaseEscapeLayer = null;
			}
		};

		syncLocks(isOpen);
		return {
			update(nextOpen: boolean) {
				syncLocks(nextOpen);
			},
			destroy() {
				syncLocks(false);
			},
		};
	}
</script>

<AlertDialogPortal {...portalProps}>
	<AlertDialogPrimitive.Overlay
		class={cn("svadmin-alert-dialog-overlay fixed inset-0 z-[var(--svadmin-z-index-base,1000)] isolate backdrop-blur-none bg-[var(--svadmin-mask,color-mix(in_srgb,var(--foreground)_60%,transparent))] animate-[svadmin-overlay-enter_var(--svadmin-duration-2,150ms)_var(--svadmin-easing-standard,ease)]", slotMap.classes.overlay)}
		style={slotMap.styles.overlay}
	/>
	<AlertDialogPrimitive.Content
		bind:ref
		data-watermark-inherit={watermarkOverlayStyle ? "true" : undefined}
		preventScroll={false}
		trapFocus={restProps.trapFocus ?? config.focusLock ?? true}
		escapeKeydownBehavior={!isAlertDialogTopmost ? "close" : (escapeKeydownBehaviorProp ?? "close")}
		onEscapeKeydown={(event) => {
			if (!isTopmostOverlayLayer(alertDialogLayerToken)) {
				event.preventDefault();
				markSuppressedLowerEscape();
				return;
			}
			userOnEscapeKeydown?.(event);
		}}
		class={cn(
			"svadmin-alert-dialog-content fixed top-1/2 left-1/2 z-[var(--svadmin-z-index-popup,calc(var(--svadmin-z-index-base,1000)+1))] grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-0 rounded-md border border-border bg-card p-0 text-foreground shadow-[var(--svadmin-shadow-overlay)] animate-[svadmin-dialog-enter_var(--svadmin-duration-2,150ms)_var(--svadmin-easing-standard,ease)] data-[state=closed]:scale-95 data-[state=closed]:opacity-0",
			slotMap.classes.content,
			className,
		)}
		style={slotMap.styles.content}
		{...restProps}
	>
		{#snippet child({ props, open: dialogOpen })}
			<div {...props} use:trackOpen={dialogOpen}>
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
			</div>
		{/snippet}
	</AlertDialogPrimitive.Content>
</AlertDialogPortal>
