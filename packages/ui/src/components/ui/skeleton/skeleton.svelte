<script lang="ts" module>
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLAttributes } from "svelte/elements";
	import type { SemanticSlotResolver, SemanticSlotsFor } from "../../../semantic-anatomy.js";

	export type SkeletonTextProps = {
		rows?: number;
		width?: (number | string)[] | number | string;
	};

	export type SkeletonImageProps = {
		shape?: 'circle' | 'square';
		size?: 'small' | 'default' | 'large';
	};

	export type SkeletonProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
		class?: string;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Skeleton">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Skeleton">> | undefined;
		loading?: boolean;
		animation?: boolean;
		active?: boolean;
		text?: boolean | SkeletonTextProps;
		image?: boolean | SkeletonImageProps;
		round?: boolean;
		children?: Snippet;
	};
</script>

<script lang="ts">
	import type { Snippet } from "svelte";
	import { resolveSemanticAnatomy } from "../../../semantic-anatomy.js";
	import { resolveSizeToken, useComponentConfig } from "../../component-config.js";

	let {
		ref = $bindable(null),
		class: className,
		classNames,
		styles,
		style,
		loading = true,
		animation = true,
		active,
		text,
		image,
		round = false,
		children,
		...restProps
	}: SkeletonProps = $props();

	const config = useComponentConfig();
	const resolvedSize = $derived(resolveSizeToken(undefined, config));
	const isAnimated = $derived(active !== undefined ? active : animation);
	const slotMap = $derived(
		resolveSemanticAnatomy({
			component: "Skeleton",
			props: { loading, active: isAnimated, round, size: resolvedSize },
			baseStyles: { root: typeof style === "string" ? style : undefined },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);

	const textConfig = $derived.by(() => {
		if (!text) return null;
		if (typeof text === 'object') {
			return {
				rows: text.rows ?? 3,
				width: text.width,
			};
		}
		return { rows: 3, width: undefined };
	});

	const imageConfig = $derived.by(() => {
		if (!image) return null;
		if (typeof image === 'object') {
			return {
				shape: image.shape ?? 'square',
				size: image.size ?? 'default',
			};
		}
		return { shape: 'square', size: 'default' };
	});

	function getLineWidth(index: number, total: number, width?: (number | string)[] | number | string): string | undefined {
		if (width === undefined) {
			return index === total - 1 ? '60%' : '100%';
		}
		if (Array.isArray(width)) {
			const w = width[index];
			if (w === undefined) return index === total - 1 ? '60%' : '100%';
			return typeof w === 'number' ? `${w}px` : w;
		}
		if (index === total - 1) {
			return typeof width === 'number' ? `${width}px` : width;
		}
		return '100%';
	}

	const imageSizeClass = $derived.by(() => {
		if (!imageConfig) return '';
		switch (imageConfig.size) {
			case 'small':
				return 'h-8 w-8';
			case 'large':
				return 'h-16 w-16';
			case 'default':
			default:
				return 'h-12 w-12';
		}
	});
</script>

{#if !loading && children}
	{@render children()}
{:else if textConfig || imageConfig}
	<div
		bind:this={ref}
		data-slot="skeleton"
		data-animation={isAnimated}
		data-size={resolvedSize}
		class={cn(
			"w-full animate-none bg-transparent",
			imageConfig && textConfig ? "flex items-start gap-4" : "space-y-3",
			slotMap.classes.root,
			className
		)}
		style={slotMap.styles.root}
		{...restProps}
	>
		{#if imageConfig}
			<div
				data-slot="skeleton-image"
				data-shape={imageConfig.shape}
				data-size={imageConfig.size}
				class={cn(
					"rounded-[var(--svadmin-skeleton-radius,var(--border-radius-small,2px))] bg-[var(--svadmin-skeleton-bg,var(--svadmin-fill-2,var(--muted)))] svadmin-skeleton forced-colors:border forced-colors:border-dashed forced-colors:border-[GrayText] forced-colors:bg-[Canvas] forced-colors:animate-none shrink-0 bg-[var(--svadmin-fill-2,var(--muted))] animate-sv-skeleton-pulse motion-reduce:animate-none in-data-[animation=true]:bg-[linear-gradient(90deg,var(--svadmin-fill-2,var(--muted))_25%,var(--svadmin-fill-3,var(--border))_37%,var(--svadmin-fill-2,var(--muted))_63%)] in-data-[animation=true]:bg-[length:400%_100%] in-data-[animation=true]:animate-sv-skeleton-shimmer in-data-[animation=true]:motion-reduce:animate-none",
					imageSizeClass,
					imageConfig.shape === 'circle' ? "rounded-full" : round ? "rounded-full" : "rounded-[var(--radius-sm)]",
					!isAnimated && "animate-none",
					slotMap.classes.image,
				)}
				style={slotMap.styles.image}
			></div>
		{/if}
		{#if textConfig}
			<div data-slot="skeleton-text" class={cn("w-full space-y-2.5 flex-1", slotMap.classes.text)} style={slotMap.styles.text}>
				{#each Array.from({ length: textConfig.rows }, (_, i) => i) as idx (idx)}
					<div
						data-slot="skeleton-line"
						class={cn(
							"rounded-[var(--svadmin-skeleton-radius,var(--border-radius-small,2px))] bg-[var(--svadmin-skeleton-bg,var(--svadmin-fill-2,var(--muted)))] svadmin-skeleton forced-colors:border forced-colors:border-dashed forced-colors:border-[GrayText] forced-colors:bg-[Canvas] forced-colors:animate-none h-4 bg-[var(--svadmin-fill-2,var(--muted))] animate-sv-skeleton-pulse motion-reduce:animate-none in-data-[animation=true]:bg-[linear-gradient(90deg,var(--svadmin-fill-2,var(--muted))_25%,var(--svadmin-fill-3,var(--border))_37%,var(--svadmin-fill-2,var(--muted))_63%)] in-data-[animation=true]:bg-[length:400%_100%] in-data-[animation=true]:animate-sv-skeleton-shimmer in-data-[animation=true]:motion-reduce:animate-none",
							round ? "rounded-full" : "rounded-[var(--radius-sm)]",
							!isAnimated && "animate-none",
							slotMap.classes.line,
						)}
						style={[slotMap.styles.line, getLineWidth(idx, textConfig.rows, textConfig.width) ? `width: ${getLineWidth(idx, textConfig.rows, textConfig.width)}` : undefined].filter(Boolean).join("; ") || undefined}
					></div>
				{/each}
			</div>
		{/if}
	</div>
{:else}
	<div
		bind:this={ref}
		data-slot="skeleton"
		data-animation={isAnimated}
		data-size={resolvedSize}
		class={cn("rounded-[var(--svadmin-skeleton-radius,var(--border-radius-small,2px))] bg-[var(--svadmin-skeleton-bg,var(--svadmin-fill-2,var(--muted)))] svadmin-skeleton forced-colors:border forced-colors:border-dashed forced-colors:border-[GrayText] forced-colors:bg-[Canvas] forced-colors:animate-none bg-[var(--svadmin-fill-2,var(--muted))] animate-sv-skeleton-pulse motion-reduce:animate-none", round ? "rounded-full" : "rounded-[var(--radius-sm)]", !isAnimated && "animate-none", slotMap.classes.root, className)}
		style={slotMap.styles.root}
		{...restProps}
	></div>
{/if}
