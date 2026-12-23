<script lang="ts" module>
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";
	import { alertRecipe } from "../../../recipes.js";
	import { type AlertVariant as AlertVariantValue } from "./alert-variants.js";

	export { alertVariants, type AlertVariant } from "./alert-variants.js";
	export type AlertType = "info" | "success" | "warning" | "error" | "normal" | AlertVariantValue;
</script>

<script lang="ts">
	import X from "@lucide/svelte/icons/x";
	import { CircleCheck, CircleAlert, Info, TriangleAlert } from "@lucide/svelte";
	import type { Snippet } from "svelte";
	import { useTranslation } from "@svadmin/core/i18n";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { hasComponentConfig, useComponentConfig } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";

	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		variant?: AlertVariantValue;
		type?: AlertType;
		visible?: boolean;
		defaultVisible?: boolean;
		closable?: boolean;
		closeLabel?: string;
		closeText?: string | Snippet;
		closeElement?: Snippet;
		title?: string | Snippet;
		message?: string | Snippet;
		content?: string | Snippet;
		description?: string | Snippet;
		showIcon?: boolean;
		center?: boolean;
		banner?: boolean;
		action?: Snippet;
		icon?: Snippet;
		onclose?: (event: MouseEvent) => void;
		onClose?: () => void;
		afterClose?: () => void;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Alert">>;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Alert">>;
		children?: Snippet;
	};

	let {
		ref = $bindable(null),
		variant: variantProp,
		type: typeProp,
		visible,
		defaultVisible = true,
		closable: closableProp,
		closeLabel,
		closeText,
		closeElement,
		title,
		message,
		content,
		description,
		showIcon: showIconProp,
		center = false,
		banner = false,
		action,
		icon,
		onclose,
		onClose,
		afterClose,
		classNames,
		styles: slotStyles,
		style: styleProp,
		class: className,
		children,
		...restProps
	}: Props = $props();

	const i18n = useTranslation();
	const componentConfig = useComponentConfig();
	const configActive = hasComponentConfig();
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? componentConfig.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const resolvedCloseLabel = $derived(
		closeLabel ?? componentText(i18n, effectiveLocale, "alert.dismiss", componentConfig.localeMessages),
	);
	const alertDefaults = $derived(componentConfig.componentDefaults['Alert'] ?? {});
	const showIcon = $derived(showIconProp ?? alertDefaults.showIcon ?? true);
	const resolvedTitle = $derived(title ?? message);
	const resolvedContent = $derived(content ?? description);
	let innerDismissed = $state(false);
	const effectiveVisible = $derived(visible !== undefined ? visible : (!innerDismissed && (defaultVisible ?? true)));
	const closable = $derived(closableProp ?? alertDefaults.closable ?? Boolean(closeText || closeElement));

	const isNormalType = $derived(typeProp === "normal");
	const variant = $derived.by<AlertVariantValue>(() => {
		if (variantProp) return variantProp;
		if (typeProp === "error") return "destructive";
		if (typeProp === "info" || typeProp === "normal") return "default";
		if (typeProp === "success" || typeProp === "warning") return typeProp;
		return (typeProp as AlertVariantValue) ?? "default";
	});

	const statusIcons = {
		default: Info,
		destructive: CircleAlert,
		warning: TriangleAlert,
		success: CircleCheck,
	} as const;

	const IconComponent = $derived(statusIcons[variant] ?? Info);

	function handleClose(event: MouseEvent) {
		onclose?.(event);
		onClose?.();
		innerDismissed = true;
		afterClose?.();
	}
	const recipeClasses = $derived(alertRecipe({ variant, banner }));
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: 'Alert',
			props: { variant, type: typeProp, closable, showIcon, center, banner },
			baseClasses: recipeClasses,
			configClassNames: componentConfig.semanticClassNames,
			configStyles: componentConfig.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);
</script>

{#if effectiveVisible}
<div
	bind:this={ref}
	data-slot="alert"
	role="alert"
	data-feedback="static"
	data-variant={variant}
	data-alert-type={isNormalType ? "normal" : variant}
	data-center={center ? "true" : undefined}
	data-closable={closable || undefined}
	style={joinInlineStyles(typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.root)}
	class={cn(anatomy.classes.root, className)}
	{...restProps}
>
	{#if icon}
		<span class={anatomy.classes.icon} style={anatomy.styles.icon}>{@render icon()}</span>
	{:else if showIcon}
		<IconComponent class={anatomy.classes.icon} style={anatomy.styles.icon} aria-hidden="true" />
	{/if}

	{#if resolvedTitle}
		<div data-slot="alert-title" class={anatomy.classes.title} style={anatomy.styles.title}>
			<!-- string | Snippet 的联合在模板里无法自动收窄，这里显式断言。 -->
			{#if typeof resolvedTitle === "string"}{resolvedTitle}{:else}{@render (resolvedTitle as Snippet)()}{/if}
		</div>
	{/if}

	{#if resolvedContent}
		<div data-slot="alert-description" class={anatomy.classes.description} style={anatomy.styles.description}>
			{#if typeof resolvedContent === "string"}{resolvedContent}{:else}{@render (resolvedContent as Snippet)()}{/if}
		</div>
	{/if}

	{@render children?.()}

	{#if action}
		<div class={anatomy.classes.action} style={anatomy.styles.action}>
			{@render action()}
		</div>
	{/if}
	{#if closable}
		<button
			type="button"
			class={cn("svadmin-alert__close", (closeText || closeElement) && "svadmin-alert__close--text w-auto h-auto px-1.5 py-0.5 text-xs font-medium")}
			data-slot="alert-close"
			aria-label={resolvedCloseLabel}
			onclick={handleClose}
		>
			{#if closeElement}
				{@render closeElement()}
			{:else if closeText}
				{#if typeof closeText === "string"}{closeText}{:else}{@render (closeText as Snippet)()}{/if}
			{:else}
				<X size={14} aria-hidden="true" />
			{/if}
		</button>
	{/if}
</div>
{/if}

<style>
	[data-slot="alert"][data-center="true"] {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		text-align: center;
	}
	[data-slot="alert"][data-center="true"] > .svadmin-alert-description {
		flex-basis: 100%;
	}
	[data-closable] {
		position: relative;
		padding-inline-end: 2.5rem;
	}
	.svadmin-alert__close {
		position: absolute;
		inset-block-start: 0.5rem;
		inset-inline-end: 0.5rem;
		display: inline-grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		padding: 0;
		border: 0;
		border-radius: var(--radius-sm);
		background: transparent;
		color: var(--muted-foreground);
		cursor: pointer;
	}
	.svadmin-alert__close:hover { background: var(--muted); color: var(--foreground); }
	.svadmin-alert__close:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
</style>
