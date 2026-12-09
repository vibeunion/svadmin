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
	import { hasComponentConfig, useComponentConfig, resolveControlSize, type ControlVariant } from "../../component-config.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";
	import { useOptionalDeclarativeFormContext } from "../../form-context.svelte.js";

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
				maxLength?: number | undefined;
				addonBefore?: string | Snippet;
				addonAfter?: string | Snippet;
				prepend?: string | Snippet;
				append?: string | Snippet;
				prefix?: Snippet;
				suffix?: Snippet;
				onclear?: () => void;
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
		maxLength,
		addonBefore,
		addonAfter,
		prepend,
		append,
		prefix,
		suffix,
		onclear,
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
	const variant = $derived(variantProp ?? inputDefaults.variant ?? config.variant ?? 'outlined');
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
	const attributes = $derived(definedOptions({ ...restProps, disabled: effectiveDisabled, size: nativeSize, maxlength: maxLength ?? restProps.maxlength }));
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

	const effectiveShowCount = $derived(Boolean(showCount || showWordLimit));
	const effectiveAddonBefore = $derived(addonBefore ?? prepend);
	const effectiveAddonAfter = $derived(addonAfter ?? append);
	const hasWrapper = $derived(!isFileInput && Boolean(allowClear || effectiveShowCount || prefix || suffix || effectiveAddonBefore || effectiveAddonAfter));
	const resolvedMaxLength = $derived(maxLength ?? (typeof restProps.maxlength === 'number' ? restProps.maxlength : undefined));
	const currentCharCount = $derived(typeof value === 'string' || typeof value === 'number' ? String(value).length : 0);
</script>

{#snippet inputElement()}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		data-size={size}
		data-variant={variant}
		data-input-state={inputState}
		aria-invalid={ariaInvalid}
		aria-busy={inputState === "loading" ? "true" : undefined}
		class={cn("svadmin-input", hasWrapper && "border-0 shadow-none bg-transparent px-0 h-full", !hasWrapper && className)}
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
		class={cn("svadmin-file-input", className)}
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
			class="svadmin-input"
			type="file"
			bind:files
			{...attributes}
			onfocus={handleFocus}
			onblur={handleBlur}
			onselect={handleSelect}
		/>
		<span class="svadmin-file-input__visual" aria-hidden="true">
			<span class="svadmin-file-input__button">{i18n.t("common.chooseFile")}</span>
			<span class="svadmin-file-input__name">{selectedFileLabel}</span>
		</span>
	</div>
{:else if hasWrapper}
	<div
		class={cn("svadmin-input-wrapper flex items-center", className)}
		data-slot="input-wrapper"
		data-size={size}
		data-variant={variant}
		data-input-state={inputState}
		data-has-addon-before={effectiveAddonBefore ? "true" : undefined}
		data-has-addon-after={effectiveAddonAfter ? "true" : undefined}
	>
		{#if effectiveAddonBefore}
			<span class="svadmin-input-addon-before" data-slot="input-addon-before">
				{#if typeof effectiveAddonBefore === 'string'}{effectiveAddonBefore}{:else}{@render effectiveAddonBefore()}{/if}
			</span>
		{/if}
		{#if prefix}
			<span class="svadmin-input-prefix" aria-hidden="true">
				{@render prefix()}
			</span>
		{/if}
		{@render inputElement()}
		{#if allowClear && filled && !effectiveDisabled}
			<button
				type="button"
				class="svadmin-input-clear"
				aria-label={clearInputLabel}
				onclick={clearInput}
			>
				<CircleX size={12} aria-hidden="true" />
			</button>
		{/if}
		{#if effectiveShowCount}
			<span class="svadmin-input-count px-2 text-[11px] tabular-nums text-muted-foreground" data-svadmin-input-count>
				{resolvedMaxLength !== undefined ? `${currentCharCount}/${resolvedMaxLength}` : currentCharCount}
			</span>
		{/if}
		{#if suffix}
			<span class="svadmin-input-suffix" aria-hidden="true">
				{@render suffix()}
			</span>
		{/if}
		{#if effectiveAddonAfter}
			<span class="svadmin-input-addon-after" data-slot="input-addon-after">
				{#if typeof effectiveAddonAfter === 'string'}{effectiveAddonAfter}{:else}{@render effectiveAddonAfter()}{/if}
			</span>
		{/if}
	</div>
{:else}
	{@render inputElement()}
{/if}
