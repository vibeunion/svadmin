<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import { selectRecipe, type SelectClassNames } from "../../../recipes.js";
	import type { HTMLSelectAttributes } from "svelte/elements";
	import RichSelect, { type RichSelectValue, type SelectLabeledValue } from "../../RichSelect.svelte";
	import NativeCustomizableSelect, {
		type CustomizableSelectOption,
	} from "../../NativeCustomizableSelect.svelte";
	import {
		normalizeSelectOptions,
		type RichSelectMode,
		type RichSelectStatus,
		type SelectFieldNames,
		type SelectOptionInput,
		type SelectOptionItem,
	} from "../../select-utils.js";
	import {
		isCoarseTouchOnlyPointer,
		supportsNativeBaseSelect,
	} from "../../../anchor-positioning.js";
	import { useComponentConfig, resolveControlSize, type ControlVariant } from "../../component-config.js";
	import { useOptionalDeclarativeFormContext } from "../../form-context.svelte.js";

	// Use HTMLElement instead of HTMLSelectElement to avoid TS error:
	// HTMLSelectElement.remove() returns void, incompatible with HTMLElement's Element return
	type SelectSize = "mini" | "small" | "default" | "large" | "compact";
	type Props = Omit<WithElementRef<HTMLSelectAttributes, HTMLElement>, "size" | "value"> & {
		value?: string | number | SelectLabeledValue | null | (string | number | SelectLabeledValue)[] | undefined;
		defaultValue?: string | number | SelectLabeledValue | null | (string | number | SelectLabeledValue)[] | undefined;
		options?: readonly SelectOptionInput[] | undefined;
		fieldNames?: SelectFieldNames | undefined;
		mode?: RichSelectMode | undefined;
		multiple?: boolean | undefined;
		maxTagCount?: number | "responsive" | undefined;
		maxTagPlaceholder?: ((omittedValues: SelectOptionItem[]) => string) | undefined;
		labelInValue?: boolean | undefined;
		virtual?: boolean | undefined;
		/** Opt into W3C Open UI `appearance: base-select` + `<selectedcontent>` fast-path (`true` explicit | `'auto'` engine+pointer probed). */
		preferNativeBaseSelect?: boolean | "auto" | undefined;
		open?: boolean | undefined;
		defaultOpen?: boolean | undefined;
		allowCreate?: boolean | undefined;
		showSearch?: boolean | undefined;
		filterOption?: boolean | ((query: string, option: SelectOptionItem) => boolean) | undefined;
		allowClear?: boolean | undefined;
		loading?: boolean | undefined;
		status?: RichSelectStatus | undefined;
		placeholder?: string;
		emptyText?: string;
		notFoundContent?: string;
		size?: SelectSize;
		/** 无边框选择。和高度尺寸分开。 */
		borderless?: boolean | undefined;
		variant?: ControlVariant | undefined;
		dropdownRender?: Snippet<[Snippet]>;
		renderOption?: Snippet<[SelectOptionItem, boolean]>;
		renderTag?: Snippet<[{ value: string | number; label: string; closable: boolean; onClose: () => void }]>;
		onChange?: ((value: RichSelectValue) => void) | undefined;
		onOpenChange?: ((open: boolean) => void) | undefined;
		onDropdownVisibleChange?: ((open: boolean) => void) | undefined;
		onsearch?: ((query: string) => void) | undefined;
		onclear?: (() => void) | undefined;
		classNames?: SelectClassNames | undefined;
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
		maxTagPlaceholder,
		labelInValue = false,
		virtual,
		preferNativeBaseSelect = false,
		open = $bindable<boolean | undefined>(undefined),
		defaultOpen = false,
		allowCreate = false,
		showSearch = false,
		filterOption,
		allowClear = false,
		loading = false,
		status = "normal",
		emptyText,
		notFoundContent,
		dropdownRender,
		renderOption,
		renderTag,
		onChange,
		onOpenChange,
		onDropdownVisibleChange,
		onsearch,
		onclear,
		classNames,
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
	const effectiveDisabled = $derived(restProps.disabled ?? formCtx?.disabled() ?? config.componentDisabled);
	const selectDefaults = $derived(config.componentDefaults['Select'] ?? {});
	const size = $derived.by(() => {
		const explicit = sizeProp ?? formCtx?.size() ?? selectDefaults.size;
		if (explicit) return explicit;
		const resolved = resolveControlSize(undefined, undefined, config.componentSize, config.density);
		return resolved === "lg" ? "large" : resolved;
	});
	const borderless = $derived(borderlessProp ?? selectDefaults.borderless ?? false);
	const variant = $derived<ControlVariant | undefined>(variantProp ?? (borderless ? 'borderless' : selectDefaults.variant ?? config.variant));
	const nativeBaseSelectSupported = $derived(
		preferNativeBaseSelect === "auto"
			? supportsNativeBaseSelect()
			: Boolean(preferNativeBaseSelect) && !isCoarseTouchOnlyPointer(),
	);
	const canUseNativeBaseSelect = $derived(
		nativeBaseSelectSupported
			&& !multiple
			&& mode === undefined
			&& !showSearch
			&& !allowCreate
			&& !allowClear
			&& !loading
			&& !labelInValue
			&& !virtual
			&& dropdownRender === undefined
			&& renderOption === undefined
			&& maxTagCount === undefined,
	);
	const useRichMode = $derived(
		!canUseNativeBaseSelect
			&& (options !== undefined
				|| multiple
				|| showSearch
				|| allowCreate
				|| allowClear
				|| loading
				|| mode !== undefined
				|| labelInValue
				|| dropdownRender === undefined
				|| renderOption !== undefined
				|| maxTagCount !== undefined),
	);
	let slotSourceEl = $state<HTMLSelectElement | null>(null);
	let extractedOptions = $state<SelectOptionInput[]>([]);

	$effect(() => {
		if ((!useRichMode && !canUseNativeBaseSelect) || options !== undefined || !slotSourceEl) {
			extractedOptions = [];
			return;
		}
		const collected: SelectOptionInput[] = [];
		const pushOption = (optEl: HTMLOptionElement, groupLabel?: string) => {
			collected.push({
				value: optEl.value,
				label: (optEl.textContent ?? optEl.value).trim(),
				...(optEl.disabled ? { disabled: true } : {}),
				...(groupLabel ? { group: groupLabel } : {}),
			});
		};
		for (const child of Array.from(slotSourceEl.children)) {
			if (child instanceof HTMLOptionElement) {
				pushOption(child);
			} else if (child instanceof HTMLOptGroupElement) {
				for (const nested of Array.from(child.querySelectorAll('option'))) {
					pushOption(nested, child.label);
				}
			}
		}
		extractedOptions = collected;
	});

	const baseSelectOptions = $derived.by((): CustomizableSelectOption[] => {
		if (!canUseNativeBaseSelect) return [];
		const normalized = normalizeSelectOptions(options ?? extractedOptions, fieldNames);
		return normalized.map((opt) => {
			const extra = opt as unknown as Record<string, unknown>;
			return {
				value: String(opt.value),
				label: opt.label,
				disabled: opt.disabled,
				badge: typeof extra['badge'] === 'string' ? extra['badge'] : undefined,
				description: typeof extra['description'] === 'string' ? extra['description'] : undefined,
				dotColor: typeof extra['dotColor'] === 'string' ? extra['dotColor'] : undefined,
			};
		});
	});
	const styles = $derived(selectRecipe({ classNames }));
</script>

{#if canUseNativeBaseSelect}
	{#if options === undefined && children}
		<select bind:this={slotSourceEl} class="sr-only" tabindex="-1" aria-hidden="true">
			{@render children()}
		</select>
	{/if}
	<NativeCustomizableSelect
		options={baseSelectOptions}
		value={typeof value === 'string' || typeof value === 'number' ? String(value) : ''}
		id={typeof restProps.id === 'string' ? restProps.id : undefined}
		name={typeof restProps.name === 'string' ? restProps.name : undefined}
		{placeholder}
		disabled={Boolean(effectiveDisabled)}
		required={Boolean(restProps.required)}
		ariaLabel={restProps['aria-label'] ?? undefined}
		class={typeof className === 'string' ? className : cn(className)}
		onchange={(next) => {
			value = next;
			onChange?.(next);
		}}
	/>
{:else if useRichMode}
	{#if options === undefined && children}
		<select bind:this={slotSourceEl} class="sr-only" tabindex="-1" aria-hidden="true">
			{@render children()}
		</select>
	{/if}
	<RichSelect
		bind:value
		bind:open
		{defaultValue}
		{defaultOpen}
		options={options ?? extractedOptions}
		{fieldNames}
		{mode}
		{multiple}
		{maxTagCount}
		{maxTagPlaceholder}
		{labelInValue}
		{virtual}
		{allowCreate}
		{showSearch}
		{filterOption}
		{allowClear}
		{loading}
		{status}
		{placeholder}
		{emptyText}
		{notFoundContent}
		{size}
		{variant}
		{dropdownRender}
		{renderOption}
		{renderTag}
		{onOpenChange}
		{onDropdownVisibleChange}
		{onsearch}
		{onclear}
		disabled={Boolean(effectiveDisabled)}
		ariaLabel={restProps['aria-label'] ?? undefined}
		class={typeof className === 'string' ? className : cn(className)}
		onchange={(next) => {
			if (!onChange) return;
			if (labelInValue) {
				onChange(next);
				return;
			}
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
		data-status={status}
		aria-invalid={status === 'error' ? 'true' : undefined}
		data-select-type={borderless ? "borderless" : "default"}
		data-variant={variant}
		class={cn("h-[var(--svadmin-control-h)]", styles.root, className)}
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
