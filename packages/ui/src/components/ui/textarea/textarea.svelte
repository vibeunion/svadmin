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

	type TextareaStatus = "success" | "error" | "loading" | "warning" | "normal";
	type TextareaSize = "mini" | "small" | "compact" | "sm" | "default" | "large" | "lg";
	type TextareaState = "default" | "focus" | "selected" | "complete" | "disabled" | "loading" | "success" | "error" | "warning";

	type Props = WithElementRef<Omit<HTMLTextareaAttributes, "onfocus" | "onblur" | "onselect">> & {
		status?: TextareaStatus | undefined;
		size?: TextareaSize | undefined;
		variant?: ControlVariant | undefined;
		maxLength?: number | undefined;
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
	const resolvedMaxLength = $derived(maxLength ?? (typeof htmlMaxLength === "number" ? htmlMaxLength : undefined));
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
	const charCount = $derived(stringValue.length);

	const inputState = $derived.by((): TextareaState => {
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

	const hasWrapper = $derived(Boolean(showWordLimit || allowClear));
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
		aria-invalid={ariaInvalid}
		aria-busy={inputState === "loading" ? "true" : undefined}
		style={joinInlineStyles(!hasWrapper && typeof styleProp === 'string' ? styleProp : undefined, !hasWrapper ? anatomy.styles.root : undefined, anatomy.styles.textarea)}
		class={cn(uiTextarea().root, hasWrapper && "w-full border-0 shadow-none bg-transparent resize-y", !hasWrapper && anatomy.classes.root, anatomy.classes.textarea, !hasWrapper && className)}
		disabled={effectiveDisabled}
		maxlength={resolvedMaxLength}
		bind:value
		{...restProps}
		onfocus={handleFocus}
		onblur={handleBlur}
		onselect={handleSelect}
	></textarea>
{/snippet}

{#if hasWrapper}
	<div
		class={cn("svadmin-textarea-wrapper", anatomy.classes.root, className)}
		style={joinInlineStyles(typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.root)}
		data-slot="textarea-wrapper"
		data-size={size}
		data-variant={variant}
		data-input-state={inputState}
	>
		{@render textareaElement()}
		{#if allowClear && filled && !effectiveDisabled}
			<button
				type="button"
				class="svadmin-textarea-clear"
				aria-label={resolvedClearLabel}
				title={resolvedClearLabel}
				onclick={clearTextarea}
			>
				<CircleX size={12} aria-hidden="true" />
			</button>
		{/if}
		{#if showWordLimit}
			<span
				class={cn("svadmin-textarea-word-limit", anatomy.classes.count)}
				style={anatomy.styles.count}
				data-slot="textarea-word-limit"
				data-limit-state={resolvedMaxLength !== undefined && charCount >= resolvedMaxLength ? "error" : undefined}
			>
				{charCount}{resolvedMaxLength !== undefined ? ` / ${resolvedMaxLength}` : ""}
			</span>
		{/if}
	</div>
{:else}
	{@render textareaElement()}
{/if}
