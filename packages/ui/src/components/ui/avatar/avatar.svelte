<script lang="ts" module>
	import { avatarVariants as resolveAvatarVariants, type AvatarSize as AvatarSizeValue, type AvatarShape as AvatarShapeValue } from "./avatar-variants.js";

	export { avatarVariants, type AvatarSize, type AvatarShape } from "./avatar-variants.js";
</script>

<script lang="ts">
	import { useTranslation } from "@svadmin/core/i18n";
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLImgAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { hasComponentConfig, useComponentConfig } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";

	type Props = WithElementRef<HTMLImgAttributes, HTMLImageElement> & {
		size?: AvatarSizeValue;
		shape?: AvatarShapeValue;
		color?: string;
		fallback?: string;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Avatar">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Avatar">> | undefined;
		style?: string;
		autoFixFontSize?: boolean;
		children?: Snippet;
		triggerType?: "mask" | "button";
		triggerIcon?: Snippet;
		onTriggerClick?: (event: MouseEvent) => void;
	};

	const PRESET_AVATAR_COLORS = new Set([
		"red",
		"orangered",
		"orange",
		"gold",
		"yellow",
		"lime",
		"green",
		"cyan",
		"blue",
		"brandblue",
		"arcoblue",
		"purple",
		"pinkpurple",
		"magenta",
		"gray",
	]);

	let {
		ref = $bindable(null),
		src,
		alt = "",
		size = "default",
		shape = "circle",
		color,
		fallback,
		classNames,
		styles,
		class: className,
		style,
		autoFixFontSize = true,
		children,
		triggerType = "mask",
		triggerIcon,
		onTriggerClick,
		...restProps
	}: Props = $props();

	const i18n = useTranslation();
	const config = useComponentConfig();
	const configActive = hasComponentConfig();
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? config.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const actionFallbackLabel = $derived(
		componentText(i18n, effectiveLocale, "avatar.action", config.localeMessages),
	);
	const triggerAriaLabel = $derived(alt ? `${alt} - ${actionFallbackLabel}` : actionFallbackLabel);

	let imgError = $state(false);
	let wrapperEl = $state<HTMLSpanElement | null>(null);
	let textEl = $state<HTMLSpanElement | null>(null);
	let textScale = $state(1);

	$effect(() => {
		void src;
		imgError = false;
	});

	const isNumericSize = $derived(typeof size === "number");
	const sizeStyle = $derived(
		isNumericSize
			? `width: ${size}px; height: ${size}px; font-size: ${Math.round((size as number) / 2)}px;`
			: undefined
	);
	const customColorStyle = $derived(
		color && !PRESET_AVATAR_COLORS.has(color)
			? `background-color: ${color}; color: var(--svadmin-text-white, Canvas);`
			: undefined
	);
	const mergedStyle = $derived(
		[style, sizeStyle].filter(Boolean).join("; ") || undefined
	);
	const fallbackStyle = $derived(
		[style, sizeStyle, customColorStyle].filter(Boolean).join("; ") || undefined
	);
	const slotMap = $derived(
		resolveSemanticAnatomy({
			component: "Avatar",
			props: { size, shape, color, hasImage: Boolean(src && !imgError) },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);

	$effect(() => {
		if (!autoFixFontSize) {
			textScale = 1;
			return;
		}
		void [size, fallback, alt, children];
		if (!wrapperEl || !textEl) return;
		const containerWidth = wrapperEl.offsetWidth;
		const contentWidth = textEl.scrollWidth;
		if (containerWidth > 0 && contentWidth > containerWidth - 8) {
			textScale = Math.min(1, Math.max(0.5, Number(((containerWidth - 8) / contentWidth).toFixed(3))));
		} else {
			textScale = 1;
		}
	});
</script>

{#snippet triggerOverlay()}
	{#if triggerIcon}
		{#if triggerType === "button"}
			<button
				type="button"
				data-slot="avatar-trigger"
				data-trigger-type="button"
				aria-label={triggerAriaLabel}
				class="svadmin-avatar-trigger absolute bottom-0 end-0 translate-x-1/4 rtl:-translate-x-1/4 translate-y-1/4 size-5 rounded-full border border-border bg-primary text-primary-foreground shadow-xs inline-flex items-center justify-center cursor-pointer"
				onclick={(event) => {
					event.stopPropagation();
					onTriggerClick?.(event);
				}}
			>
				{@render triggerIcon()}
			</button>
		{:else}
			<button
				type="button"
				data-slot="avatar-trigger"
				data-trigger-type="mask"
				aria-label={triggerAriaLabel}
				class="svadmin-avatar-trigger absolute inset-0 flex items-center justify-center rounded-[inherit] border-0 bg-[var(--svadmin-mask,color-mix(in_oklab,CanvasText_45%,transparent))] text-[var(--svadmin-text-white,Canvas)] opacity-0 hover:opacity-100 focus-visible:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
				onclick={(event) => onTriggerClick?.(event)}
			>
				{@render triggerIcon()}
			</button>
		{/if}
	{/if}
{/snippet}

{#if src && !imgError}
	<span
		data-size={isNumericSize ? "custom" : size}
		data-shape={shape}
		data-color={color}
		class={cn(
			"relative inline-flex",
			triggerIcon && triggerType === "button" ? "overflow-visible" : "overflow-hidden",
			resolveAvatarVariants({ size, shape }),
			slotMap.classes.root,
			className,
		)}
		style={[mergedStyle, slotMap.styles.root].filter(Boolean).join("; ") || undefined}
	>
		<img
			bind:this={ref}
			data-slot="avatar"
			{src}
			{alt}
			class={cn("svadmin-avatar-image block aspect-square size-full rounded-[inherit] object-cover", slotMap.classes.image)}
			style={slotMap.styles.image}
			onerror={() => { imgError = true; }}
			{...restProps}
		/>
		{@render triggerOverlay()}
	</span>
{:else}
	<span
		bind:this={wrapperEl}
		data-slot="avatar-fallback"
		data-size={isNumericSize ? "custom" : size}
		data-shape={shape}
		data-color={color}
		data-auto-fix-font-size={autoFixFontSize ? "true" : "false"}
		class={cn(
			"relative inline-flex",
			triggerIcon && triggerType === "button" ? "overflow-visible" : "overflow-hidden",
			resolveAvatarVariants({ size, shape }),
			"data-[size=default]:size-[var(--svadmin-avatar-size,2.5rem)] data-[shape=square]:rounded-[var(--svadmin-avatar-square-radius,var(--radius-md))] not-data-[color]:bg-[var(--svadmin-avatar-bg,var(--svadmin-fill-4,var(--muted)))] not-data-[color]:text-[var(--svadmin-avatar-color,var(--foreground))] svadmin-avatar-fallback",
			slotMap.classes.root,
			className
		)}
		style={[fallbackStyle, slotMap.styles.root].filter(Boolean).join("; ") || undefined}
	>
		<span
			class={cn("svadmin-avatar-fallback inline-flex size-full items-center justify-center rounded-[inherit]", slotMap.classes.fallback)}
			style={[customColorStyle, slotMap.styles.fallback].filter(Boolean).join("; ") || undefined}
		>
			<span
				bind:this={textEl}
				class="svadmin-avatar-text inline-block whitespace-nowrap"
				style={textScale < 1 ? `transform: scale(${textScale});` : undefined}
			>
				{#if children}
					{@render children()}
				{:else}
					{fallback ?? alt?.charAt(0).toUpperCase() ?? "?"}
				{/if}
			</span>
		</span>
		{@render triggerOverlay()}
	</span>
{/if}
