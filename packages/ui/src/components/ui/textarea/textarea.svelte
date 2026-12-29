<script lang="ts">
	import type { HTMLTextareaAttributes } from "svelte/elements";
	import { useTranslation } from "@svadmin/core/i18n";
	import { CircleX } from "@lucide/svelte";
	import { cn, type WithElementRef } from "../../../utils.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { textareaRecipe as uiTextarea } from "../../../recipes.js";
	import { hasComponentConfig, useComponentConfig, resolveControlSize, type ControlVariant } from "../../component-config.js";
	import { useOptionalDeclarativeFormContext } from "../../form-context.svelte.js";
	import { componentText, resolveComponentLocale } from "../../component-messages.js";
	import { resolveInputCountState, type InputCountConfig, type MaxLengthProp } from "../../../input-count.js";

	type TextareaStatus = "success" | "error" | "loading" | "warning" | "normal";
	type TextareaSize = "mini" | "small" | "compact" | "sm" | "default" | "large" | "lg";
	type TextareaState = "default" | "focus" | "selected" | "complete" | "disabled" | "loading" | "success" | "error" | "warning";

	type Props = WithElementRef<Omit<HTMLTextareaAttributes, "onfocus" | "onblur" | "onselect">> & {
		status?: TextareaStatus | undefined;
		size?: TextareaSize | undefined;
		variant?: ControlVariant | undefined;
		maxLength?: MaxLengthProp | undefined;
		count?: InputCountConfig | undefined;
		showWordLimit?: boolean | undefined;
		allowClear?: boolean | undefined;
		clearLabel?: string | undefined;
		autoSize?: boolean | { minRows?: number; maxRows?: number } | undefined;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Textarea">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Textarea">> | undefined;
		onclear?: (() => void) | undefined;
		onfocus?: HTMLTextareaAttributes["onfocus"];
		onblur?: HTMLTextareaAttributes["onblur"];
		onselect?: HTMLTextareaAttributes["onselect"];
	};

	let {
		ref = $bindable(null),
		value = $bindable(),
		disabled,
		status,
		size: sizeProp,
		variant: variantProp,
		maxLength,
		count: countConfig,
		maxlength: htmlMaxLength,
		showWordLimit = false,
		allowClear = false,
		clearLabel,
		autoSize = false,
		classNames,
		styles: slotStyles,
		onclear,
		style: styleProp,
		class: className,
		"aria-invalid": ariaInvalid,
		onfocus,
		onblur,
		onselect,
		...restProps
	}: Props = $props();

	const i18n = useTranslation();
	const config = useComponentConfig();
	const configActive = hasComponentConfig();
	const formCtx = useOptionalDeclarativeFormContext();
	const effectiveDisabled = $derived(disabled ?? formCtx?.disabled() ?? config.componentDisabled);
	const effectiveMaxLengthProp = $derived<MaxLengthProp | undefined>(
		maxLength ?? (typeof htmlMaxLength === "number" ? htmlMaxLength : undefined),
	);
	const effectiveLocale = $derived(
		resolveComponentLocale({
			configLocale: configActive ? config.locale : undefined,
			i18nLocale: i18n.locale,
		}),
	);
	const resolvedClearLabel = $derived(
		clearLabel ?? componentText(i18n, effectiveLocale, "textarea.clear", config.localeMessages),
	);
	const variant = $derived(variantProp ?? config.componentDefaults['Input']?.variant ?? config.variant);
	const size = $derived(
		resolveControlSize(sizeProp ?? formCtx?.size(), config.componentDefaults['Input']?.size, config.componentSize, config.density),
	);

	let focused = $state(false);
	let textSelected = $state(false);

	function readSelected(node: EventTarget | null): boolean {
		if (!(node instanceof HTMLTextAreaElement)) return false;
		if (node.selectionStart == null || node.selectionEnd == null) return false;
		return node.selectionStart !== node.selectionEnd;
	}

	const stringValue = $derived(value != null ? String(value) : "");
	const filled = $derived(stringValue.length > 0);
	const countState = $derived(resolveInputCountState(stringValue, effectiveMaxLengthProp, countConfig));
	const countConfigVisible = $derived(countConfig !== undefined && countConfig.show !== false);
	const effectiveShowWordLimit = $derived(Boolean(showWordLimit || countConfigVisible));
	const counterText = $derived(
		typeof countConfig?.show === "function"
			? countState.counterText
			: countState.max !== undefined
				? `${countState.count} / ${countState.max}`
				: String(countState.count),
	);

	$effect(() => {
		if (!countConfig?.exceedFormatter) return;
		if (countState.displayValue !== stringValue) {
			value = countState.displayValue;
		}
	});

	const inputState = $derived.by((): TextareaState => {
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

	function handleFocus(event: FocusEvent & { currentTarget: EventTarget & HTMLTextAreaElement }) {
		focused = true;
		textSelected = readSelected(event.currentTarget);
		onfocus?.(event);
	}

	function handleBlur(event: FocusEvent & { currentTarget: EventTarget & HTMLTextAreaElement }) {
		focused = false;
		textSelected = false;
		onblur?.(event);
	}

	function handleSelect(event: Event & { currentTarget: EventTarget & HTMLTextAreaElement }) {
		textSelected = readSelected(event.currentTarget);
		onselect?.(event);
	}

	function clearTextarea() {
		if (effectiveDisabled) return;
		value = "";
		onclear?.();
	}

	const hasWrapper = $derived(Boolean(effectiveShowWordLimit || allowClear));
	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: 'Textarea',
			props: { size, variant, status, disabled: effectiveDisabled, state: inputState, wrapped: hasWrapper },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles: slotStyles,
		}),
	);

	$effect(() => {
		const el = ref;
		if (!el || !autoSize) return;
		void value;
		const cfg = typeof autoSize === "object" ? autoSize : {};
		const minRows = cfg.minRows ?? 1;
		const maxRows = cfg.maxRows;
		const computed = typeof getComputedStyle === "function" ? getComputedStyle(el) : null;
		const lineH = computed ? (parseFloat(computed.lineHeight) || 20) : 20;
		const padY = computed ? ((parseFloat(computed.paddingTop) || 0) + (parseFloat(computed.paddingBottom) || 0)) : 8;
		const minH = minRows * lineH + padY;
		el.style.height = "auto";
		let nextH = Math.max(minH, el.scrollHeight || minH);
		if (maxRows !== undefined) {
			const maxH = maxRows * lineH + padY;
			if (nextH > maxH) {
				nextH = maxH;
				el.style.overflowY = "auto";
			} else {
				el.style.overflowY = "hidden";
			}
		} else {
			el.style.overflowY = "hidden";
		}
		el.style.height = `${nextH}px`;
	});
</script>

{#snippet textareaElement()}
	<textarea
		bind:this={ref}
		data-slot="textarea"
		data-size={size}
		data-variant={variant}
		data-input-state={inputState}
		data-exceeded={countState.exceeded ? "true" : undefined}
		aria-invalid={ariaInvalid}
		aria-busy={inputState === "loading" ? "true" : undefined}
		style={joinInlineStyles(!hasWrapper && typeof styleProp === 'string' ? styleProp : undefined, !hasWrapper ? anatomy.styles.root : undefined, anatomy.styles.textarea)}
		class={cn(uiTextarea().root, hasWrapper && "w-full border-0 shadow-none bg-transparent resize-y aria-invalid:border-transparent aria-invalid:bg-transparent aria-invalid:shadow-none data-[input-state=error]:border-transparent data-[input-state=error]:bg-transparent data-[input-state=error]:shadow-none data-[input-state=warning]:border-transparent data-[input-state=warning]:bg-transparent data-[input-state=warning]:shadow-none", allowClear && filled && !effectiveDisabled && "pe-5", effectiveShowWordLimit && "pb-5.5", !hasWrapper && anatomy.classes.root, "placeholder:text-[var(--svadmin-input-placeholder-color,var(--svadmin-text-3,var(--muted-foreground)))] not-forced-colors:focus-visible:outline-[length:var(--svadmin-input-focus-ring-width,0px)] not-forced-colors:focus-visible:shadow-none", anatomy.classes.textarea, !hasWrapper && className)}
		disabled={effectiveDisabled}
		maxlength={countState.nativeMaxLength}
		bind:value
		{...restProps}
		onfocus={handleFocus}
		onblur={handleBlur}
		onselect={handleSelect}
	></textarea>
{/snippet}

{#if hasWrapper}
	<div
		class={cn("svadmin-textarea-wrapper group/textarea-wrap relative block w-full rounded-sm border border-[var(--svadmin-input-border-color,transparent)] bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] text-foreground focus-within:border-ring focus-within:outline-none focus-within:not-data-[variant=borderless]:not-data-[variant=underlined]:not-data-[input-state=error]:not-data-[input-state=warning]:bg-[var(--svadmin-input-focus-bg,var(--card))] data-[variant=outlined]:border-border data-[variant=outlined]:bg-card data-[variant=outlined]:data-[input-state=error]:border-destructive data-[variant=outlined]:data-[input-state=error]:bg-card data-[variant=outlined]:has-[.svadmin-textarea[aria-invalid=true]]:border-destructive data-[variant=outlined]:has-[.svadmin-textarea[aria-invalid=true]]:bg-card has-[.svadmin-textarea:enabled:read-only]:border-border has-[.svadmin-textarea:enabled:read-only]:bg-[var(--svadmin-fill-1)] has-[.svadmin-textarea:enabled:read-only]:text-foreground [.layout-clean-flat_&]:has-[.svadmin-textarea:enabled:read-only]:border-border [.layout-clean-flat_&]:has-[.svadmin-textarea:enabled:read-only]:bg-[var(--svadmin-fill-1)] [.layout-clean-flat_&]:has-[.svadmin-textarea:enabled:read-only]:text-foreground data-[input-state=error]:border-transparent data-[input-state=error]:bg-[var(--danger-light-1)] data-[input-state=error]:shadow-none data-[input-state=error]:hover:border-transparent data-[input-state=error]:hover:bg-[var(--danger-light-2)] has-[.svadmin-textarea[aria-invalid=true]]:border-transparent has-[.svadmin-textarea[aria-invalid=true]]:bg-[var(--danger-light-1)] has-[.svadmin-textarea[aria-invalid=true]]:shadow-none has-[.svadmin-textarea[aria-invalid=true]]:hover:border-transparent has-[.svadmin-textarea[aria-invalid=true]]:hover:bg-[var(--danger-light-2)] data-[input-state=warning]:border-transparent data-[input-state=warning]:bg-[var(--warning-light-1)] data-[input-state=warning]:shadow-none data-[input-state=warning]:hover:border-transparent data-[input-state=warning]:hover:bg-[var(--warning-light-2)] data-[input-state=success]:border-[var(--success,var(--primary))] focus-within:data-[input-state=error]:border-destructive focus-within:data-[input-state=error]:bg-background focus-within:has-[.svadmin-textarea[aria-invalid=true]]:border-destructive focus-within:has-[.svadmin-textarea[aria-invalid=true]]:bg-background focus-within:data-[input-state=warning]:border-[var(--warning)] focus-within:data-[input-state=warning]:bg-background has-[.svadmin-textarea:disabled]:cursor-not-allowed has-[.svadmin-textarea:disabled]:bg-[var(--svadmin-fill-2,var(--muted))] data-[input-state=disabled]:cursor-not-allowed data-[input-state=disabled]:bg-[var(--svadmin-fill-2,var(--muted))] data-[variant=borderless]:border-transparent data-[variant=borderless]:bg-transparent data-[variant=borderless]:shadow-none data-[variant=underlined]:rounded-none data-[variant=underlined]:border-transparent data-[variant=underlined]:border-b-border data-[variant=underlined]:bg-transparent data-[variant=underlined]:shadow-none data-[variant=underlined]:focus-within:border-b-ring", anatomy.classes.root, className)}
		style={joinInlineStyles(typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.root)}
		data-slot="textarea-wrapper"
		data-size={size}
		data-variant={variant}
		data-input-state={inputState}
		data-exceeded={countState.exceeded ? "true" : undefined}
	>
		{@render textareaElement()}
		{#if allowClear && filled && !effectiveDisabled}
			<button
				type="button"
				class="svadmin-textarea-clear invisible absolute top-2.5 end-2.5 ms-0 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-xs leading-none text-muted-foreground group-hover/textarea-wrap:visible group-focus-within/textarea-wrap:visible group-has-[.svadmin-textarea:disabled]/textarea-wrap:hidden group-data-[input-state=disabled]/textarea-wrap:hidden hover:text-foreground"
				aria-label={resolvedClearLabel}
				title={resolvedClearLabel}
				onclick={clearTextarea}
			>
				<CircleX size={12} aria-hidden="true" />
			</button>
		{/if}
		{#if effectiveShowWordLimit}
			<span
				class={cn("svadmin-textarea-word-limit absolute bottom-1.5 end-2.5 select-none text-xs leading-[1.5715] text-muted-foreground data-[limit-state=error]:text-destructive", anatomy.classes.count)}
				style={joinInlineStyles(anatomy.styles.count, countState.exceeded ? 'color: var(--destructive)' : undefined)}
				data-slot="textarea-word-limit"
				data-limit-state={countState.exceeded || (countState.max !== undefined && countState.count >= countState.max) ? "error" : undefined}
			>
				{counterText}
			</span>
		{/if}
	</div>
{:else}
	{@render textareaElement()}
{/if}
