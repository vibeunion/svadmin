<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLSelectAttributes } from "svelte/elements";
	import RichSelect from "../../RichSelect.svelte";
	import type { RichSelectMode, RichSelectStatus, SelectFieldNames, SelectOptionInput, SelectOptionItem } from "../../select-utils.js";
	import { useComponentConfig, resolveControlSize, type ControlVariant } from "../../component-config.js";
	import { useOptionalDeclarativeFormContext } from "../../form-context.svelte.js";

	// Use HTMLElement instead of HTMLSelectElement to avoid TS error:
	// HTMLSelectElement.remove() returns void, incompatible with HTMLElement's Element return
	type SelectSize = "mini" | "small" | "default" | "large" | "compact";
	type Props = Omit<WithElementRef<HTMLSelectAttributes, HTMLElement>, "size" | "value"> & {
		value?: string | number | null | (string | number)[] | undefined;
		defaultValue?: string | number | null | (string | number)[] | undefined;
		options?: readonly SelectOptionInput[] | undefined;
		fieldNames?: SelectFieldNames | undefined;
		mode?: RichSelectMode | undefined;
		multiple?: boolean | undefined;
		maxTagCount?: number | undefined;
		allowCreate?: boolean | undefined;
		showSearch?: boolean | undefined;
		filterOption?: boolean | ((query: string, option: SelectOptionItem) => boolean) | undefined;
		allowClear?: boolean | undefined;
		loading?: boolean | undefined;
		status?: RichSelectStatus | undefined;
		placeholder?: string;
		emptyText?: string;
		size?: SelectSize;
		/** 无边框选择。和高度尺寸分开。 */
		borderless?: boolean | undefined;
		variant?: ControlVariant | undefined;
		renderOption?: Snippet<[SelectOptionItem, boolean]>;
		renderTag?: Snippet<[{ value: string | number; label: string; closable: boolean; onClose: () => void }]>;
		onChange?: ((value: string | number | null | (string | number)[]) => void) | undefined;
		onsearch?: ((query: string) => void) | undefined;
		onclear?: (() => void) | undefined;
	};

	let {
		ref = $bindable(null),
		value = $bindable(""),
		defaultValue,
		options,
		fieldNames,
		mode,
		multiple = false,
		maxTagCount,
		allowCreate = false,
		showSearch = false,
		filterOption,
		allowClear = false,
		loading = false,
		status = "normal",
		emptyText,
		renderOption,
		renderTag,
		onChange,
		onsearch,
		onclear,
		class: className,
		placeholder,
		size: sizeProp,
		borderless: borderlessProp,
		variant: variantProp,
		children,
		...restProps
	}: Props = $props();

	const config = useComponentConfig();
	const formCtx = useOptionalDeclarativeFormContext();
	const effectiveDisabled = $derived(restProps.disabled ?? formCtx?.disabled() ?? false);
	const selectDefaults = $derived(config.componentDefaults['Select'] ?? {});
	const size = $derived.by(() => {
		const explicit = sizeProp ?? formCtx?.size() ?? selectDefaults.size;
		if (explicit) return explicit;
		const resolved = resolveControlSize(undefined, undefined, config.componentSize, config.density);
		return resolved === "lg" ? "large" : resolved;
	});
	const borderless = $derived(borderlessProp ?? selectDefaults.borderless ?? false);
	const variant = $derived<ControlVariant>(variantProp ?? (borderless ? 'borderless' : selectDefaults.variant ?? config.variant ?? 'outlined'));
	const useRichMode = $derived(
		options !== undefined || multiple || showSearch || allowCreate || allowClear || loading || mode !== undefined,
	);
</script>

{#if useRichMode}
	<RichSelect
		bind:value
		{defaultValue}
		{options}
		{fieldNames}
		{mode}
		{multiple}
		{maxTagCount}
		{allowCreate}
		{showSearch}
		{filterOption}
		{allowClear}
		{loading}
		{status}
		{placeholder}
		{emptyText}
		{size}
		{variant}
		{renderOption}
		{renderTag}
		{onsearch}
		{onclear}
		disabled={Boolean(effectiveDisabled)}
		ariaLabel={restProps['aria-label'] ?? undefined}
		class={typeof className === 'string' ? className : cn(className)}
		onchange={(next) => {
			if (!onChange) return;
			const unwrap = (v: unknown) =>
				typeof v === 'object' && v !== null && 'value' in v ? (v as { value: string | number }).value : v;
			const normalized = Array.isArray(next)
				? (next.map(unwrap) as (string | number)[])
				: (unwrap(next) as string | number | null);
			onChange(normalized);
		}}
	/>
{:else}
	<select
		bind:this={ref}
		data-slot="select"
		data-size={size}
		data-select-type={borderless ? "borderless" : "default"}
		data-variant={variant}
		class={cn(
			"svadmin-select",
			className
		)}
		disabled={Boolean(effectiveDisabled)}
		bind:value
		{...restProps}
	>
		{#if placeholder}
			<option value="" disabled selected>{placeholder}</option>
		{/if}
		{@render children?.()}
	</select>
{/if}
