<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { cardRecipe } from "../../../recipes.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { useComponentConfig } from "../../component-config.js";
	import { Skeleton } from "../skeleton/index.js";
	import CardHeader from "./card-header.svelte";
	import CardTitle from "./card-title.svelte";
	import CardAction from "./card-action.svelte";
	import CardContent from "./card-content.svelte";
	type Props = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		size?: "default" | "sm" | "small" | "mini";
		hoverable?: boolean;
		bordered?: boolean;
		loading?: boolean;
		title?: string | Snippet;
		extra?: Snippet;
		cover?: Snippet;
		actions?: Snippet;
		headerStyle?: string;
		bodyStyle?: string;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Card">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Card">> | undefined;
	};

	let {
		ref = $bindable(null),
		class: className,
		style: styleProp,
		children,
		size: sizeProp,
		hoverable: hoverableProp,
		bordered: borderedProp,
		loading = false,
		title,
		extra,
		cover,
		actions,
		headerStyle,
		bodyStyle,
		classNames,
		styles: slotStyles,
		...restProps
	}: Props = $props();
	const componentConfig = useComponentConfig();
	const cardDefaults = $derived(componentConfig.componentDefaults['Card'] ?? {});
	const size = $derived(sizeProp ?? cardDefaults.size ?? "default");
	const hoverable = $derived(hoverableProp ?? cardDefaults.hoverable ?? false);
	const bordered = $derived(borderedProp ?? cardDefaults.bordered ?? true);
	const normalizedSize = $derived<"default" | "sm">(
		size === "small" || size === "mini" || size === "sm" ? "sm" : "default"
	);
	const baseSlots = $derived(
		cardRecipe({
			size: normalizedSize,
			hoverable,
			bordered,
			hasCover: Boolean(cover),
			hasActions: Boolean(actions),
		})
	);
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: "Card",
			props: { size: normalizedSize, hoverable, bordered, loading },
			baseClasses: baseSlots,
			configClassNames: componentConfig.semanticClassNames,
			configStyles: componentConfig.semanticStyles,
			classNames,
			styles: slotStyles,
		})
	);
	const styles = $derived(anatomy.classes);
</script>

<div
	bind:this={ref}
	data-slot="card"
	data-size={normalizedSize}
	data-bordered={bordered ? "true" : "false"}
	data-hoverable={hoverable ? "true" : undefined}
	class={cn("data-[interactive=true]:hover:shadow-[var(--svadmin-surface-hover-shadow)] data-[hoverable=true]:hover:shadow-[var(--svadmin-surface-hover-shadow)]", styles.root, className)}
	style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, anatomy.styles.root)}
	{...restProps}
>
	{#if loading}
		<div class={styles.loading} style={anatomy.styles.loading} data-slot="card-loading">
			<Skeleton class="h-6 w-1/3" />
			<Skeleton class="h-4 w-full" />
			<Skeleton class="h-4 w-4/5" />
			<Skeleton class="h-16 w-full mt-2" />
		</div>
	{:else}
		{#if cover}
			<div class={styles.cover} style={anatomy.styles.cover} data-slot="card-cover">
				{@render cover()}
			</div>
		{/if}
		{#if title || extra}
			<CardHeader
				class={styles.header}
				style={joinInlineStyles(headerStyle, anatomy.styles.header)}
			>
				{#if title}
					<CardTitle class={styles.title} style={anatomy.styles.title}>
						{#if typeof title === "string"}
							{title}
						{:else}
							<!-- string | Snippet 的联合在模板里无法自动收窄，这里显式断言。 -->
							{@render (title as Snippet)()}
						{/if}
					</CardTitle>
				{/if}
				{#if extra}
					<CardAction class={styles.action} style={anatomy.styles.action}>
						{@render extra()}
					</CardAction>
				{/if}
			</CardHeader>
		{/if}
		{#if title || extra}
			<CardContent class={styles.body} style={joinInlineStyles(bodyStyle, anatomy.styles.body)}>
				{@render children?.()}
			</CardContent>
		{:else if bodyStyle || anatomy.styles.body}
			<div class={styles.body} style={joinInlineStyles(bodyStyle, anatomy.styles.body)}>
				{@render children?.()}
			</div>
		{:else}
			{@render children?.()}
		{/if}
		{#if actions}
			<div
				class={cn(
					"svadmin-card__actions border-t border-border flex items-center justify-end gap-2 bg-muted/10",
					normalizedSize === "sm" ? "px-3 py-2" : "px-6 py-3"
				)}
				data-slot="card-actions"
			>
				{@render actions()}
			</div>
		{/if}
	{/if}
</div>
