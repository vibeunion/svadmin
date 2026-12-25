<script lang="ts" module>
	import { badgeVariants as resolveBadgeVariants, type BadgeVariant as BadgeVariantValue } from "./badge-variants.js";

	export { badgeVariants, type BadgeVariant } from "./badge-variants.js";
	export type BadgeStatus = 'success' | 'processing' | 'default' | 'error' | 'warning' | 'danger' | 'info' | 'primary';
	export type BadgeSize = "default" | "compact" | "small" | "mini" | "large";
</script>

<script lang="ts">
	import type { HTMLAnchorAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "../../../utils.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { useComponentConfig, resolveControlSize } from "../../component-config.js";

	let {
		ref = $bindable(null),
		href,
		class: className,
		style: styleProp,
		variant = "default",
		size: sizeProp,
		count,
		overflowCount: overflowCountProp,
		maxCount,
		dot = false,
		status,
		text,
		offset,
		showZero = false,
		color,
		countStyle,
		dotStyle,
		classNames,
		styles,
		children,
		...restProps
	}: WithElementRef<HTMLAnchorAttributes> & {
		variant?: BadgeVariantValue;
		size?: BadgeSize;
		count?: number | string | undefined;
		overflowCount?: number | undefined;
		maxCount?: number | undefined;
		dot?: boolean | undefined;
		status?: BadgeStatus | undefined;
		text?: string | undefined;
		offset?: [number, number] | undefined;
		showZero?: boolean | undefined;
		color?: string | undefined;
		countStyle?: string | undefined;
		dotStyle?: string | undefined;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Badge">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Badge">> | undefined;
	} = $props();

	const config = useComponentConfig();
	const badgeDefaults = $derived(config.componentDefaults['Badge'] ?? {});
	const size = $derived.by(() => {
		const explicit = sizeProp ?? badgeDefaults.size;
		if (explicit) return explicit;
		const resolved = resolveControlSize(undefined, undefined, config.componentSize, config.density);
		return resolved === "lg" ? "large" : resolved;
	});
	const overflowCount = $derived(overflowCountProp ?? badgeDefaults.overflowCount ?? 99);
	const isSmall = $derived(size === 'small' || size === 'compact' || size === 'mini');

	const isStatusMode = $derived(count !== undefined || dot || status !== undefined);

	const effectiveOverflowCount = $derived(maxCount ?? overflowCount);

	const displayCount = $derived.by(() => {
		if (count === undefined) return null;
		if (typeof count === 'number') {
			if (count === 0 && !showZero) return null;
			if (count > effectiveOverflowCount) return `${effectiveOverflowCount}+`;
			return String(count);
		}
		return count;
	});

	const hasBadge = $derived(dot || displayCount !== null);

	const offsetStyle = $derived.by(() => {
		if (!offset) return '';
		const [x, y] = offset;
		const sign = config.direction === 'rtl' ? -1 : 1;
		return `transform: translate(calc(${sign * 50}% + ${sign * x}px), calc(-50% + ${y}px));`;
	});

	const PRESET_BADGE_COLORS: Record<string, string> = {
		red: 'var(--svadmin-palette-red-6)',
		orangered: 'var(--svadmin-palette-orangered-6)',
		orange: 'var(--svadmin-palette-orange-6)',
		gold: 'var(--svadmin-palette-gold-6)',
		yellow: 'var(--svadmin-palette-yellow-6)',
		lime: 'var(--svadmin-palette-lime-6)',
		green: 'var(--svadmin-palette-green-6)',
		cyan: 'var(--svadmin-palette-cyan-6)',
		blue: 'var(--svadmin-palette-blue-6)',
		brandblue: 'var(--svadmin-palette-brandblue-6)',
		purple: 'var(--svadmin-palette-purple-6)',
		pinkpurple: 'var(--svadmin-palette-pinkpurple-6)',
		magenta: 'var(--svadmin-palette-magenta-6)',
		gray: 'var(--svadmin-palette-gray-6)',
	};

	const isPresetColor = $derived(Boolean(color && color in PRESET_BADGE_COLORS));
	const resolvedColor = $derived(color ? (PRESET_BADGE_COLORS[color] ?? color) : undefined);
	const resolvedCountTextColor = $derived(
		color === 'yellow' || color === 'gold' || color === 'lime'
			? 'var(--svadmin-ink)'
			: undefined,
	);

	const statusColorClass = $derived.by(() => {
		if (resolvedColor) return '';
		switch (status) {
			case 'success':
				return 'bg-success';
			case 'processing':
			case 'primary':
			case 'info':
				return 'bg-primary';
			case 'warning':
				return 'bg-warning';
			case 'error':
			case 'danger':
				return 'bg-destructive';
			case 'default':
			default:
				return 'bg-muted-foreground';
		}
	});

	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: 'Badge',
			props: { variant, size, count, dot, status, color },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);
	const rootInlineStyle = $derived(
		joinInlineStyles(typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.root),
	);
</script>

{#if status !== undefined && !children}
	<!-- 独立状态徽标 (Status Badge) -->
	<svelte:element
		this={href ? "a" : "span"}
		bind:this={ref}
		data-svadmin-component="badge"
		data-slot="badge-status"
		data-status={status}
		data-color={color}
		data-size={size}
		{href}
		style={rootInlineStyle}
		class={cn('inline-flex items-center gap-2 text-sm text-foreground', anatomy.classes.root, className)}
		{...restProps}
	>
		<span class="relative flex h-1.5 w-1.5">
			{#if status === 'processing'}
				<span class={cn('absolute inline-flex h-full w-full animate-ping rounded-full opacity-75', statusColorClass)} style={resolvedColor ? `background-color: ${resolvedColor}` : undefined}></span>
			{/if}
			<span class={cn('relative inline-flex h-1.5 w-1.5 rounded-full', statusColorClass, anatomy.classes.dot)} style={joinInlineStyles(resolvedColor ? `background-color: ${resolvedColor}` : undefined, anatomy.styles.dot)}></span>
		</span>
		{#if text}
			<span class="svadmin-badge-status-text select-none text-xs">{text}</span>
		{/if}
	</svelte:element>
{:else if isStatusMode && children}
	<!-- 包裹宿主元素右上角角标 (Wrapped Badge) -->
	<svelte:element
		this={href ? "a" : "span"}
		bind:this={ref}
		data-svadmin-component="badge"
		data-slot="badge-wrapper"
		data-color={color}
		data-size={size}
		{href}
		style={rootInlineStyle}
		class={cn('relative inline-flex shrink-0 align-middle', anatomy.classes.root, className)}
		{...restProps}
	>
		{@render children()}
		{#if hasBadge}
			{#if dot}
				<span
					data-slot="badge-dot"
					data-color={color}
					class={cn(
						'svadmin-badge-ring ring-1 ring-[var(--svadmin-badge-ring-color,var(--popover))] absolute top-0 end-0 z-10 h-1.5 w-1.5 rounded-full transform translate-x-1/2 rtl:-translate-x-1/2 -translate-y-1/2',
						status ? statusColorClass : 'bg-destructive',
						anatomy.classes.dot,
					)}
					style={joinInlineStyles(offsetStyle, resolvedColor ? `background-color: ${resolvedColor}` : undefined, dotStyle, anatomy.styles.dot)}
				></span>
			{:else if displayCount !== null}
				<span
					data-slot="badge-count"
					data-color={color}
					class={cn(
						'svadmin-badge-ring svadmin-badge-count ring-1 ring-[var(--svadmin-badge-ring-color,var(--popover))] [font-size:var(--svadmin-text-caption,0.75rem)] tabular-nums absolute top-0 end-0 z-10 flex items-center justify-center rounded-full leading-none shadow-xs transform translate-x-1/2 rtl:-translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-medium',
						isSmall ? 'min-w-3.5 h-3.5 px-1' : 'min-w-5 h-5 px-1.5',
						status ? cn(statusColorClass, 'text-primary-foreground') : 'bg-destructive text-destructive-foreground',
						anatomy.classes.dot,
					)}
					style={joinInlineStyles(offsetStyle, resolvedColor ? `background-color: ${resolvedColor}` : undefined, resolvedCountTextColor ? `color: ${resolvedCountTextColor}` : undefined, countStyle, anatomy.styles.dot)}
				>
					{displayCount}
				</span>
			{/if}
		{/if}
	</svelte:element>
{:else if isStatusMode && !children && hasBadge}
	<!-- 独立数字角标或小红点 (Standalone Badge) -->
	<svelte:element
		this={href ? "a" : "span"}
		bind:this={ref}
		data-svadmin-component="badge"
		data-slot="badge-standalone"
		data-color={color}
		data-size={size}
		{href}
		style={rootInlineStyle}
		class={cn('inline-flex items-center align-middle', anatomy.classes.root, className)}
		{...restProps}
	>
		{#if dot}
			<span
				class={cn('h-1.5 w-1.5 rounded-full', status ? statusColorClass : 'bg-destructive', anatomy.classes.dot)}
				style={joinInlineStyles(resolvedColor ? `background-color: ${resolvedColor}` : undefined, dotStyle, anatomy.styles.dot)}
			></span>
		{:else if displayCount !== null}
			<span
				class={cn(
					'svadmin-badge-count [font-size:var(--svadmin-text-caption,0.75rem)] tabular-nums flex items-center justify-center rounded-full leading-none shadow-xs whitespace-nowrap font-medium',
					isSmall ? 'min-w-3.5 h-3.5 px-1' : 'min-w-5 h-5 px-1.5',
					status ? cn(statusColorClass, 'text-primary-foreground') : 'bg-destructive text-destructive-foreground',
					anatomy.classes.dot,
				)}
				style={joinInlineStyles(resolvedColor ? `background-color: ${resolvedColor}` : undefined, resolvedCountTextColor ? `color: ${resolvedCountTextColor}` : undefined, countStyle, anatomy.styles.dot)}
			>
				{displayCount}
			</span>
		{/if}
	</svelte:element>
{:else}
	<!-- 原始基础标签 (Pill Variant Badge) -->
	<svelte:element
		this={href ? "a" : "span"}
		bind:this={ref}
		data-svadmin-component="badge"
		data-slot="badge"
		data-variant={variant}
		data-color={color}
		data-size={size}
		{href}
		style={joinInlineStyles(color && !isPresetColor ? `background-color: color-mix(in srgb, ${color} 12%, transparent); color: ${color}; border-color: color-mix(in srgb, ${color} 25%, transparent)` : undefined, rootInlineStyle)}
		class={cn(resolveBadgeVariants({ variant }), anatomy.classes.root, className)}
		{...restProps}
	>
		{@render children?.()}
	</svelte:element>
{/if}
