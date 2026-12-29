<script lang="ts">
	import { Checkbox as CheckboxPrimitive } from "bits-ui";
	import { getContext, type Snippet } from "svelte";
	import { cn, type WithoutChildrenOrChild } from "../../../utils.js";
	import CheckIcon from '@lucide/svelte/icons/check';
	import MinusIcon from '@lucide/svelte/icons/minus';
	import {
		CHECKBOX_GROUP_CONTEXT_KEY,
		type CheckboxGroupContextValue,
	} from "../../checkbox-group-context.js";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { useComponentConfig } from "../../component-config.js";
	import { useOptionalDeclarativeFormContext } from "../../form-context.svelte.js";

	export type CheckboxSize = "default" | "compact" | "small" | "mini" | "large";

	const uid = $props.id();
	const labelId = `svadmin-cb-${uid}`;

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		defaultChecked,
		indeterminate = $bindable(false),
		defaultIndeterminate,
		value,
		size: sizeProp,
		disabled: disabledProp,
		classNames,
		styles,
		style,
		class: className,
		children: childrenProp,
		onchange,
		onChange,
		...restProps
	}: Omit<WithoutChildrenOrChild<CheckboxPrimitive.RootProps>, "size" | "value"> & {
		value?: string | number;
		size?: CheckboxSize;
		defaultChecked?: boolean;
		defaultIndeterminate?: boolean;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Checkbox">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Checkbox">> | undefined;
		children?: Snippet;
		onchange?: (checked: boolean) => void;
		onChange?: (checked: boolean) => void;
	} = $props();

	const config = useComponentConfig();
	const groupContext = getContext<CheckboxGroupContextValue | undefined>(CHECKBOX_GROUP_CONTEXT_KEY);
	const formCtx = useOptionalDeclarativeFormContext();
	const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled);
	const size = $derived(
		sizeProp
			?? formCtx?.size()
			?? (config.density === "compact" || config.componentSize === "sm" || config.componentSize === "mini"
				? "compact"
				: config.componentSize === "lg"
					? "large"
					: "default"),
	);

	let initialized = false;
	$effect(() => {
		if (!initialized) {
			initialized = true;
			if (defaultChecked !== undefined && !checked) checked = defaultChecked;
			if (defaultIndeterminate !== undefined && !indeterminate) indeterminate = defaultIndeterminate;
		}
	});

	const normalizedSize = $derived(
		size === "small" || size === "mini" ? "compact" : size === "large" ? "default" : size
	);

	const effectiveChecked = $derived(
		groupContext && value !== undefined ? groupContext.isSelected(value) : checked
	);
	const effectiveDisabled = $derived(Boolean(disabled || groupContext?.disabled));
	const slotMap = $derived(
		resolveSemanticAnatomy({
			component: "Checkbox",
			props: { checked: effectiveChecked, indeterminate, disabled: effectiveDisabled, size: normalizedSize },
			baseStyles: { root: typeof style === "string" ? style : undefined },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);

	function handleCheckedChange(val: boolean | "indeterminate") {
		const isChecked = val === true;
		if (groupContext && value !== undefined) {
			groupContext.toggle(value, isChecked);
		} else {
			checked = isChecked;
		}
		restProps.onCheckedChange?.(isChecked);
		onChange?.(isChecked);
		onchange?.(isChecked);
	}
</script>

{#snippet checkboxControl()}
	<CheckboxPrimitive.Root
		bind:ref
		data-slot="checkbox"
		data-size={normalizedSize}
		class={cn("svadmin-checkbox relative flex size-[14px] shrink-0 cursor-pointer items-center justify-center rounded-[2px] border-2 border-[var(--svadmin-fill-3,var(--border))] bg-card text-primary-foreground outline-none transition-[background-color,border-color,box-shadow] duration-[var(--svadmin-motion-fast,150ms)] ease-[var(--svadmin-motion-easing,ease-out)] focus-visible:border-ring focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] disabled:cursor-not-allowed disabled:border-border disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 enabled:not-data-[state=checked]:not-data-[state=indeterminate]:not-data-[checked]:hover:border-primary data-[state=checked]:border-transparent data-[state=checked]:bg-primary data-[state=indeterminate]:border-transparent data-[state=indeterminate]:bg-primary data-[checked]:border-transparent data-[checked]:bg-primary disabled:data-[state=checked]:border-transparent disabled:data-[state=checked]:bg-[var(--primary-3,var(--svadmin-fill-3))] disabled:data-[state=checked]:text-primary-foreground disabled:data-[state=indeterminate]:border-transparent disabled:data-[state=indeterminate]:bg-[var(--primary-3,var(--svadmin-fill-3))] disabled:data-[state=indeterminate]:text-primary-foreground disabled:data-[checked]:border-transparent disabled:data-[checked]:bg-[var(--primary-3,var(--svadmin-fill-3))] disabled:data-[checked]:text-primary-foreground", !childrenProp && slotMap.classes.root, !childrenProp && className)}
		style={!childrenProp ? slotMap.styles.root : undefined}
		checked={effectiveChecked}
		bind:indeterminate
		disabled={effectiveDisabled}
		{...(value !== undefined ? { value: String(value) } : {})}
		{...(childrenProp && !restProps["aria-label"] ? { "aria-labelledby": labelId } : {})}
		{...restProps}
		onCheckedChange={handleCheckedChange}
	>
		{#snippet children({ checked, indeterminate })}
			<div
				data-slot="checkbox-indicator"
				class={cn("svadmin-checkbox-indicator grid place-content-center text-current [&>svg]:size-2.5", slotMap.classes.indicator)}
				style={slotMap.styles.indicator}
			>
				{#if checked}
					<CheckIcon />
				{:else if indeterminate}
					<MinusIcon />
				{/if}
			</div>
		{/snippet}
	</CheckboxPrimitive.Root>
{/snippet}

{#if childrenProp}
	<label
		data-disabled={effectiveDisabled ? "true" : undefined}
		class={cn("svadmin-checkbox-wrapper inline-flex items-center gap-2 cursor-pointer select-none text-sm text-foreground data-[disabled=true]:cursor-not-allowed data-[disabled=true]:text-[var(--svadmin-text-4)] data-[disabled=true]:opacity-100 data-[disabled=true]:[&_.svadmin-checkbox:not([data-state=checked]):not([data-state=indeterminate]):not([data-checked])]:border-border data-[disabled=true]:[&_.svadmin-checkbox:not([data-state=checked]):not([data-state=indeterminate]):not([data-checked])]:bg-[var(--svadmin-fill-2,var(--muted))]", effectiveDisabled && "cursor-not-allowed", slotMap.classes.root, className)}
		style={slotMap.styles.root}
	>
		{@render checkboxControl()}
		<span id={labelId} class={cn("svadmin-checkbox-label", slotMap.classes.label)} style={slotMap.styles.label}>{@render childrenProp()}</span>
	</label>
{:else}
	{@render checkboxControl()}
{/if}
