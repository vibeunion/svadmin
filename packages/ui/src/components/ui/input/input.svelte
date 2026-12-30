<script
	lang="ts"
	generics="Type extends HTMLInputTypeAttribute | undefined = undefined"
>
	import type { HTMLInputAttributes, HTMLInputTypeAttribute } from "svelte/elements";
	import type { Snippet } from "svelte";
	import { CircleX } from "@lucide/svelte";
	import { useTranslation } from "@svadmin/core/i18n";
	import { definedOptions } from "@svadmin/core/options";
	import { cn, type WithElementRef } from "../../../utils.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { inputRecipe } from "../../../recipes.js";
	import { hasComponentConfig, useComponentConfig, resolveControlSize, type ControlVariant } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";
	import { useOptionalDeclarativeFormContext } from "../../form-context.svelte.js";
	import { resolveInputCountState, type InputCountConfig, type MaxLengthProp } from "../../../input-count.js";

	type InputValue = Type extends "number" | "range"
		? number | null | undefined
		: string | null | undefined;

	type InputStatus = "success" | "error" | "loading" | "warning" | "normal";
	type InputSize = "mini" | "small" | "compact" | "sm" | "default" | "large" | "lg";
	type InputState = "default" | "focus" | "selected" | "complete" | "disabled" | "loading" | "success" | "error" | "warning";

	type InputHandlers = {
		onfocus?: HTMLInputAttributes["onfocus"];
		onblur?: HTMLInputAttributes["onblur"];
		onselect?: HTMLInputAttributes["onselect"];
	};

	type Props = WithElementRef<Omit<HTMLInputAttributes, "type" | "value" | "size" | "onfocus" | "onblur" | "onselect" | "prefix">> &
			{
				size?: InputSize | undefined;
				variant?: ControlVariant | undefined;
				nativeSize?: number;
				status?: InputStatus | undefined;
				allowClear?: boolean;
				showCount?: boolean;
				showWordLimit?: boolean;
				count?: InputCountConfig | undefined;
				maxLength?: MaxLengthProp | undefined;
				addonBefore?: string | Snippet;
				addonAfter?: string | Snippet;
				prepend?: string | Snippet;
				append?: string | Snippet;
				prefix?: Snippet;
				suffix?: Snippet;
				onclear?: () => void;
				classNames?: SemanticSlotResolver<SemanticSlotsFor<"Input">>;
				styles?: SemanticSlotResolver<SemanticSlotsFor<"Input">>;
			} &
			InputHandlers &
			(Type extends "file"
				? { type: "file"; files?: FileList | undefined; value?: never }
				: { type?: Type; files?: undefined; value?: InputValue });

	let {
		ref = $bindable(null),
		value = $bindable(),
		type,
		files = $bindable(),
		disabled,
		size: sizeProp,
		variant: variantProp,
		nativeSize,
		status,
		allowClear: allowClearProp,
		showCount = false,
		showWordLimit = false,
		count: countConfig,
		maxLength,
		addonBefore,
		addonAfter,
		prepend,
		append,
		prefix,
		suffix,
		onclear,
		classNames,
		styles: slotStyles,
		style: styleProp,
		class: className,
		"data-slot": dataSlot = "input",
		"aria-invalid": ariaInvalid,
		onfocus,
		onblur,
		onselect,
		...restProps
	}: Props = $props();

	const config = useComponentConfig();
	const configActive = hasComponentConfig();
	const formCtx = useOptionalDeclarativeFormContext();
	const effectiveDisabled = $derived(disabled ?? formCtx?.disabled() ?? config.componentDisabled);
	const inputDefaults = $derived(config.componentDefaults['Input'] ?? {});
	const allowClear = $derived(allowClearProp ?? inputDefaults.allowClear ?? false);
	const variant = $derived(variantProp ?? inputDefaults.variant ?? config.variant);
	const size = $derived(
		resolveControlSize(sizeProp ?? formCtx?.size(), inputDefaults.size, config.componentSize, config.density),
	);

	const i18n = useTranslation();
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? config.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const clearInputLabel = $derived(
		componentText(i18n, effectiveLocale, "input.clear", config.localeMessages),
	);
	const isFileInput = $derived(type?.toLowerCase() === "file");
	const isDateInput = $derived(["date", "datetime-local", "month", "week", "time"].includes(type?.toLowerCase() ?? ""));
	const rawValue = $derived(value == null ? "" : String(value));
	const effectiveMaxLengthProp = $derived<MaxLengthProp | undefined>(
		maxLength ?? (typeof restProps.maxlength === "number" ? restProps.maxlength : undefined),
	);
	const countState = $derived(resolveInputCountState(rawValue, effectiveMaxLengthProp, countConfig));
	const attributes = $derived(definedOptions({ ...restProps, disabled: effectiveDisabled, size: nativeSize, maxlength: countState.nativeMaxLength }));
	const selectedFiles = $derived(files ? Array.from(files) : []);
	const selectedFileLabel = $derived.by(() => {
		const firstFile = selectedFiles[0];
		if (firstFile === undefined) return i18n.t("common.noFileChosen");
		if (selectedFiles.length === 1) return firstFile.name;
		return i18n.t("common.filesSelected", { count: selectedFiles.length });
	});

	let focused = $state(false);
	let textSelected = $state(false);

	function readSelected(node: EventTarget | null): boolean {
		if (!(node instanceof HTMLInputElement) && !(node instanceof HTMLTextAreaElement)) return false;
		if (node.selectionStart == null || node.selectionEnd == null) return false;
		return node.selectionStart !== node.selectionEnd;
	}

	const filled = $derived.by(() => {
		if (isFileInput) return selectedFiles.length > 0;
		if (value == null) return false;
		return String(value).length > 0;
	});

	const inputState = $derived.by((): InputState => {
		if (effectiveDisabled) return "disabled";
		if (countState.exceeded && countState.errorOnly) return "error";
		if (status === "loading") return "loading";
		if (status === "error" || ariaInvalid === true || ariaInvalid === "true") return "error";
		if (status === "warning") return "warning";
		if (status === "success") return "success";
		if (focused && textSelected) return "selected";
		if (focused) return "focus";
		if (filled) return "complete";
		return "default";
	});

	function handleFocus(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
		focused = true;
		textSelected = readSelected(event.currentTarget);
		onfocus?.(event);
	}

	function handleBlur(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) {
		focused = false;
		textSelected = false;
		onblur?.(event);
	}

	function handleSelect(event: Event & { currentTarget: EventTarget & HTMLInputElement }) {
		textSelected = readSelected(event.currentTarget);
		onselect?.(event);
	}

	function clearInput() {
		if (effectiveDisabled) return;
		value = "" as InputValue;
		onclear?.();
	}

	const countConfigVisible = $derived(countConfig !== undefined && countConfig.show !== false);
	const effectiveShowCount = $derived(Boolean(showCount || showWordLimit || countConfigVisible));
	const effectiveAddonBefore = $derived(addonBefore ?? prepend);
	const effectiveAddonAfter = $derived(addonAfter ?? append);
	const hasWrapper = $derived(!isFileInput && Boolean(allowClear || effectiveShowCount || prefix || suffix || effectiveAddonBefore || effectiveAddonAfter));

	$effect(() => {
		if (!countConfig?.exceedFormatter || typeof value === "number") return;
		if (countState.displayValue !== rawValue) {
			value = countState.displayValue as InputValue;
		}
	});
	const recipeClasses = $derived(inputRecipe({ wrapped: hasWrapper }));
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: 'Input',
			props: { type, size, variant, status, disabled: effectiveDisabled, state: inputState, wrapped: hasWrapper },
			baseClasses: recipeClasses,
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);
</script>

{#snippet inputElement()}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		data-size={size}
		data-variant={variant}
		data-input-state={inputState}
		data-exceeded={countState.exceeded ? "true" : undefined}
		aria-invalid={ariaInvalid}
		aria-busy={inputState === "loading" ? "true" : undefined}
		style={joinInlineStyles(!hasWrapper && typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.input)}
		class={cn("h-[var(--svadmin-control-h)] placeholder:text-[var(--svadmin-input-placeholder-color,var(--svadmin-text-3,var(--muted-foreground)))] not-forced-colors:focus-visible:outline-[length:var(--svadmin-input-focus-ring-width,0px)] not-forced-colors:focus-visible:shadow-none", anatomy.classes.input, !hasWrapper && className)}
		{type}
		lang={isDateInput ? effectiveLocale : undefined}
		bind:value
		{...attributes}
		onfocus={handleFocus}
		onblur={handleBlur}
		onselect={handleSelect}
	/>
{/snippet}

{#if isFileInput}
	<div
		class={cn("svadmin-file-input relative h-9 w-full min-w-0", anatomy.classes.wrapper, className)}
		style={joinInlineStyles(typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.wrapper)}
		data-disabled={effectiveDisabled ? "true" : undefined}
		data-input-state={inputState}
	>
		<input
			bind:this={ref}
			data-slot={dataSlot}
			data-size={size}
			data-input-type="file"
			data-input-state={inputState}
			aria-invalid={ariaInvalid}
			aria-busy={inputState === "loading" ? "true" : undefined}
			style={anatomy.styles.input}
			class={cn("svadmin-input peer absolute inset-0 z-1 h-full cursor-pointer appearance-none border-0 p-0 opacity-0", anatomy.classes.input)}
			type="file"
			bind:files
			{...attributes}
			onfocus={handleFocus}
			onblur={handleBlur}
			onselect={handleSelect}
		/>
		<span class="svadmin-file-input__visual pointer-events-none flex size-full items-center gap-3 overflow-hidden rounded-sm border border-border bg-card py-1 ps-1 pe-3 text-muted-foreground shadow-[var(--shadow-control)] transition-colors peer-focus-visible:border-ring peer-focus-visible:outline-[length:var(--svadmin-focus-width)] peer-focus-visible:outline-offset-[var(--svadmin-focus-offset)] peer-focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] in-data-[disabled=true]:opacity-100 in-data-[disabled=true]:bg-[var(--svadmin-fill-2,var(--muted))] in-data-[disabled=true]:text-[var(--svadmin-text-4)]" aria-hidden="true">
			<span class="svadmin-file-input__button inline-flex h-7 shrink-0 items-center rounded-md border border-border/60 bg-muted px-2.5 text-xs whitespace-nowrap text-foreground">{i18n.t("common.chooseFile")}</span>
			<span class="svadmin-file-input__name truncate">{selectedFileLabel}</span>
		</span>
	</div>
{:else if hasWrapper}
	<div
		class={cn(anatomy.classes.wrapper, className)}
		style={joinInlineStyles(typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.wrapper)}
		data-slot="input-wrapper"
		data-size={size}
		data-variant={variant}
		data-input-state={inputState}
		data-exceeded={countState.exceeded ? "true" : undefined}
		data-has-addon-before={effectiveAddonBefore ? "true" : undefined}
		data-has-addon-after={effectiveAddonAfter ? "true" : undefined}
	>
		{#if effectiveAddonBefore}
			<span class={anatomy.classes.addonBefore} style={anatomy.styles.addonBefore} data-slot="input-addon-before">
				{#if typeof effectiveAddonBefore === 'string'}{effectiveAddonBefore}{:else}{@render effectiveAddonBefore()}{/if}
			</span>
		{/if}
		{#if prefix}
			<span class={anatomy.classes.prefix} style={anatomy.styles.prefix} aria-hidden="true">
				{@render prefix()}
			</span>
		{/if}
		{@render inputElement()}
		{#if allowClear && filled && !effectiveDisabled}
			<button
				type="button"
				class="svadmin-input-clear invisible ms-1 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-xs leading-none text-muted-foreground group-hover/input-wrap:visible group-focus-within/input-wrap:visible group-has-[.svadmin-input:disabled]/input-wrap:hidden group-data-[input-state=disabled]/input-wrap:hidden hover:text-foreground"
				aria-label={clearInputLabel}
				onclick={clearInput}
			>
				<CircleX size={12} aria-hidden="true" />
			</button>
		{/if}
		{#if effectiveShowCount}
			<span
				class={anatomy.classes.count}
				style={joinInlineStyles(anatomy.styles.count, countState.exceeded ? 'color: var(--destructive)' : undefined)}
				data-svadmin-input-count
				data-slot="input-word-limit"
				data-limit-state={countState.exceeded ? "error" : undefined}
			>
				{countState.counterText}
			</span>
		{/if}
		{#if suffix}
			<span class={anatomy.classes.suffix} style={anatomy.styles.suffix} aria-hidden="true">
				{@render suffix()}
			</span>
		{/if}
		{#if effectiveAddonAfter}
			<span class={anatomy.classes.addonAfter} style={anatomy.styles.addonAfter} data-slot="input-addon-after">
				{#if typeof effectiveAddonAfter === 'string'}{effectiveAddonAfter}{:else}{@render effectiveAddonAfter()}{/if}
			</span>
		{/if}
	</div>
{:else}
	{@render inputElement()}
{/if}
