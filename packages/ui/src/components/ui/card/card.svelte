<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { cardRecipe, type CardClassNames } from "../../../recipes.js";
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
		classNames?: CardClassNames;
	};

	let {
		ref = $bindable(null),
		class: className,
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
	const styles = $derived(
		cardRecipe({
			size: normalizedSize,
			hoverable,
			bordered,
			hasCover: Boolean(cover),
			hasActions: Boolean(actions),
			classNames,
		})
	);
</script>

<div
	bind:this={ref}
	data-slot="card"
	data-size={normalizedSize}
	data-bordered={bordered ? "true" : "false"}
	data-hoverable={hoverable ? "true" : undefined}
	class={cn(styles.root, className)}
	{...restProps}
>
	{#if loading}
		<div class={styles.loading} data-slot="card-loading">
			<Skeleton class="h-6 w-1/3" />
			<Skeleton class="h-4 w-full" />
			<Skeleton class="h-4 w-4/5" />
			<Skeleton class="h-16 w-full mt-2" />
		</div>
	{:else}
		{#if cover}
			<div class={styles.cover} data-slot="card-cover">
				{@render cover()}
			</div>
		{/if}
		{#if title || extra}
			<CardHeader
				class={styles.header}
				style={headerStyle}
			>
				{#if title}
					<CardTitle class={classNames?.title}>
						{#if typeof title === "string"}
							{title}
						{:else}
							<!-- string | Snippet 的联合在模板里无法自动收窄，这里显式断言。 -->
							{@render (title as Snippet)()}
						{/if}
					</CardTitle>
				{/if}
				{#if extra}
					<CardAction class={classNames?.action}>
						{@render extra()}
					</CardAction>
				{/if}
			</CardHeader>
		{/if}
		{#if title || extra}
			<CardContent class={classNames?.body} style={bodyStyle}>
				{@render children?.()}
			</CardContent>
		{:else if bodyStyle}
			<div class={classNames?.body} style={bodyStyle}>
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
