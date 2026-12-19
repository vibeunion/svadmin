<script lang="ts">
	import { Plus } from "@lucide/svelte";
	import { useTranslation } from "@svadmin/core/i18n";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { tabsRecipe } from "../../../recipes.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import type { HTMLAttributes } from "svelte/elements";
	import { hasComponentConfig, resolveSizeToken, useComponentConfig } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";
	import {
		setTabsContext,
		type TabsVariant,
		type TabsOrientation,
		type TabsPosition,
		type TabsSize,
	} from "./tabs-context.svelte.js";

	type Props = WithElementRef<Omit<HTMLAttributes<HTMLDivElement>, "onchange">> & {
		value?: string;
		activeTab?: string;
		defaultValue?: string;
		defaultActiveTab?: string;
		type?: TabsVariant | undefined;
		variant?: TabsVariant | undefined;
		orientation?: TabsOrientation | undefined;
		direction?: TabsOrientation | undefined;
		tabPosition?: TabsPosition | undefined;
		position?: TabsPosition | undefined;
		size?: TabsSize | undefined;
		editable?: boolean | undefined;
		addLabel?: string | undefined;
		destroyOnHide?: boolean | undefined;
		lazyload?: boolean | undefined;
		onAdd?: (() => void) | undefined;
		onDelete?: ((value: string) => void) | undefined;
		onValueChange?: ((value: string) => void) | undefined;
		onChange?: ((value: string) => void) | undefined;
		onchange?: ((value: string) => void) | undefined;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Tabs">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Tabs">> | undefined;
	};

	let {
		ref = $bindable(null),
		value = $bindable(""),
		activeTab = $bindable(""),
		defaultValue,
		defaultActiveTab,
		type,
		variant: variantProp,
		orientation,
		direction,
		tabPosition: tabPositionProp,
		position: positionProp,
		size: sizeProp,
		editable = false,
		addLabel,
		destroyOnHide = true,
		lazyload = false,
		onAdd,
		onDelete,
		onValueChange,
		onChange,
		onchange,
		classNames,
		styles: slotStyles,
		class: className,
		style: styleProp,
		children,
		...restProps
	}: Props = $props();

	// svelte-ignore state_referenced_locally
	let innerValue = $state(value || activeTab || defaultValue || defaultActiveTab || "");

	$effect(() => {
		if (value && value !== innerValue) {
			innerValue = value;
		} else if (activeTab && activeTab !== innerValue) {
			innerValue = activeTab;
		}
	});

	const i18n = useTranslation();
	const config = useComponentConfig();
	const configActive = hasComponentConfig();
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? config.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const resolvedAddLabel = $derived(
		addLabel ?? componentText(i18n, effectiveLocale, "tabs.add", config.localeMessages),
	);
	const size = $derived<TabsSize>(resolveSizeToken(sizeProp, config));
	const resolvedPosition = $derived<TabsPosition>(tabPositionProp ?? positionProp ?? (direction === "vertical" || orientation === "vertical" ? "left" : "top"));
	const resolvedOrientation = $derived<TabsOrientation>(
		direction ?? orientation ?? (resolvedPosition === "left" || resolvedPosition === "right" ? "vertical" : "horizontal"),
	);
	const resolvedVariant = $derived(type ?? variantProp ?? "default");
	const uid = $props.id();
	const sanitizeTabKey = (key: string) => encodeURIComponent(key).replace(/%/g, "_");

	setTabsContext({
		get value() {
			return innerValue;
		},
		get variant() {
			return resolvedVariant;
		},
		get orientation() {
			return resolvedOrientation;
		},
		get tabPosition() {
			return resolvedPosition;
		},
		get size() {
			return size;
		},
		get destroyOnHide() {
			return destroyOnHide;
		},
		get lazyload() {
			return lazyload;
		},
		get classNames() {
			return anatomy.classes;
		},
		get anatomy() {
			return anatomy;
		},
		triggerId(tabKey) {
			return `svadmin-tab-${uid}-trigger-${sanitizeTabKey(tabKey)}`;
		},
		contentId(tabKey) {
			return `svadmin-tab-${uid}-panel-${sanitizeTabKey(tabKey)}`;
		},
		select(nextValue) {
			if (nextValue === innerValue) return;
			innerValue = nextValue;
			value = nextValue;
			activeTab = nextValue;
			onValueChange?.(nextValue);
			onChange?.(nextValue);
			onchange?.(nextValue);
		},
	});
	const baseSlots = $derived(
		tabsRecipe({
			position: resolvedPosition,
			orientation: resolvedOrientation,
		})
	);
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: "Tabs",
			props: { value: innerValue, variant: resolvedVariant, orientation: resolvedOrientation, tabPosition: resolvedPosition, size, editable },
			baseClasses: baseSlots,
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		})
	);
	const styles = $derived(anatomy.classes);
</script>

<div
	bind:this={ref}
	data-slot="tabs"
	data-variant={resolvedVariant}
	data-orientation={resolvedOrientation}
	data-tab-position={resolvedPosition}
	data-size={size}
	data-editable={editable ? "true" : undefined}
	class={cn(styles.root, className)}
	style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, anatomy.styles.root)}
	{...restProps}
>
	{@render children?.()}
	{#if editable && onAdd}
		<button
			type="button"
			data-slot="tabs-add"
			aria-label={resolvedAddLabel}
			class="svadmin-tabs__add inline-flex items-center gap-1 self-start rounded border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
			onclick={onAdd}
		>
			<Plus class="size-3.5" aria-hidden="true" />
			<span>{resolvedAddLabel}</span>
		</button>
	{/if}
</div>
