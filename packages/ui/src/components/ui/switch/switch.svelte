<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLButtonAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import { Loader2 } from "@lucide/svelte";
	import {
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import { useComponentConfig } from "../../component-config.js";
	import { useOptionalDeclarativeFormContext } from "../../form-context.svelte.js";

	type SwitchSize = "default" | "small" | "mini" | "medium" | "large";
	type SwitchType = "circle" | "round" | "line";

	type Props = Omit<WithElementRef<HTMLButtonAttributes, HTMLButtonElement>, "type" | "value" | "onchange" | "disabled"> & {
		checked?: boolean | undefined;
		defaultChecked?: boolean | undefined;
		value?: string | number | boolean | undefined;
		checkedValue?: string | number | boolean | undefined;
		uncheckedValue?: string | number | boolean | undefined;
		type?: SwitchType | undefined;
		beforeChange?: ((nextChecked: boolean) => boolean | Promise<boolean>) | undefined;
		disabled?: boolean | undefined;
		loading?: boolean | undefined;
		size?: SwitchSize | undefined;
		checkedText?: string | Snippet | undefined;
		uncheckedText?: string | Snippet | undefined;
		checkedIcon?: Snippet | undefined;
		uncheckedIcon?: Snippet | undefined;
		classNames?: SemanticSlotResolver<SemanticSlotsFor<"Switch">> | undefined;
		styles?: SemanticSlotResolver<SemanticSlotsFor<"Switch">> | undefined;
		onCheckedChange?: ((checked: boolean) => void) | undefined;
		onChange?: ((checked: boolean, event?: Event) => void) | undefined;
		onchange?: ((checked: boolean, event?: Event) => void) | undefined;
	};

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		defaultChecked,
		value = $bindable(),
		checkedValue = true,
		uncheckedValue = false,
		type: switchType = "circle",
		beforeChange,
		disabled: disabledProp,
		loading = false,
		size: sizeProp,
		checkedText,
		uncheckedText,
		checkedIcon,
		uncheckedIcon,
		classNames,
		styles,
		onCheckedChange,
		onChange,
		onchange,
		class: className,
		style: styleProp,
		...restProps
	}: Props = $props();

	let pendingBeforeChange = $state(false);
	let initialized = false;
	$effect(() => {
		if (!initialized) {
			initialized = true;
			if (value !== undefined) {
				checked = value === checkedValue;
			} else if (defaultChecked !== undefined && !checked) {
				checked = defaultChecked;
			}
		} else if (value !== undefined) {
			const nextFromValue = value === checkedValue;
			if (nextFromValue !== checked) checked = nextFromValue;
		}
	});

	const config = useComponentConfig();
	const formCtx = useOptionalDeclarativeFormContext();
	const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled);
	const size = $derived.by(() => {
		const target = sizeProp ?? formCtx?.size() ?? (config.componentSize === "mini" ? "mini" : (config.density === "compact" || config.componentSize === "sm" ? "small" : "default"));
		if (target === "small" || target === "mini") return "small";
		return "default";
	});

	const inactive = $derived(disabled || loading || pendingBeforeChange);
	const slotMap = $derived(
		resolveSemanticAnatomy({
			component: "Switch",
			props: { checked, disabled, loading, size, switchType },
			baseStyles: { root: typeof styleProp === "string" ? styleProp : undefined },
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		}),
	);

	function commitToggle(next: boolean, event: MouseEvent) {
		checked = next;
		if (value !== undefined) {
			value = next ? checkedValue : uncheckedValue;
		}
		onCheckedChange?.(next);
		onChange?.(next, event);
		onchange?.(next, event);
	}

	function toggle(event: MouseEvent) {
		if (inactive) return;
		const next = !checked;
		if (!beforeChange) {
			commitToggle(next, event);
			return;
		}
		const decision = beforeChange(next);
		if (decision instanceof Promise) {
			pendingBeforeChange = true;
			void decision.then((ok) => {
				if (ok !== false) commitToggle(next, event);
			}).finally(() => {
				pendingBeforeChange = false;
			});
			return;
		}
		if (decision !== false) commitToggle(next, event);
	}
</script>

<button
	bind:this={ref}
	type="button"
	role="switch"
	aria-checked={checked}
	aria-busy={loading || pendingBeforeChange ? "true" : undefined}
	data-state={checked ? "checked" : "unchecked"}
	data-slot="switch"
	data-size={size}
	data-switch-type={switchType}
	data-loading={loading || pendingBeforeChange ? "true" : undefined}
	data-with-text={checkedText || uncheckedText ? "true" : undefined}
	disabled={inactive}
	class={cn("enabled:not-data-[loading=true]:not-data-[state=checked]:bg-[var(--svadmin-switch-unchecked-bg,var(--svadmin-fill-4,var(--input)))] enabled:not-data-[loading=true]:data-[state=checked]:bg-[var(--svadmin-switch-checked-bg,var(--primary))] svadmin-switch group/switch relative inline-flex [--svadmin-switch-dot:16px] [--svadmin-switch-dot-inset:4px] [--svadmin-switch-dir:1] h-[var(--svadmin-switch-height)] w-[var(--svadmin-switch-width)] before:content-[''] before:absolute before:inset-[calc(-1*var(--svadmin-switch-hit-area))] before:rounded-full aria-[invalid=true]:outline-[length:var(--svadmin-focus-width)] aria-[invalid=true]:outline-solid aria-[invalid=true]:outline-destructive aria-[invalid=true]:outline-offset-[var(--svadmin-focus-offset)] forced-colors:border-[ButtonText] forced-colors:data-[state=checked]:bg-[Highlight] forced-colors:data-[state=checked]:forced-color-adjust-none shrink-0 cursor-pointer items-center rounded-full border-0 bg-[var(--svadmin-fill-4,var(--input))] p-0 shadow-none outline-none transition-colors duration-[var(--svadmin-duration-1,100ms)] ease-[var(--svadmin-easing-standard,ease)] touch-manipulation [-webkit-tap-highlight-color:transparent] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:opacity-100 data-[loading=true]:cursor-not-allowed data-[loading=true]:bg-[var(--svadmin-fill-2,var(--muted))] data-[loading=true]:opacity-100 [@media(pointer:coarse)]:[--svadmin-switch-hit-area:0.75rem] rtl:[--svadmin-switch-dir:-1] data-[size=small]:[--svadmin-switch-width:var(--svadmin-switch-width-sm)] data-[size=small]:[--svadmin-switch-height:var(--svadmin-switch-height-sm)] data-[size=small]:[--svadmin-switch-dot:12px] data-[size=small]:[--svadmin-switch-dot-inset:2px] data-[state=checked]:bg-primary data-[state=checked]:disabled:bg-[var(--primary-light-3,var(--primary-3))] data-[state=checked]:data-[loading=true]:bg-[var(--primary-light-3,var(--primary-3))] not-data-[state=checked]:not-disabled:not-data-[loading=true]:hover:bg-[var(--svadmin-fill-3,var(--border))] data-[state=checked]:not-disabled:not-data-[loading=true]:hover:bg-[var(--primary-5,color-mix(in_srgb,var(--primary)_88%,white))] data-[switch-type=round]:rounded-[var(--border-radius-small,2px)] data-[switch-type=round]:before:rounded-[var(--border-radius-small,2px)] data-[switch-type=line]:h-1.5 data-[switch-type=line]:overflow-visible data-[switch-type=line]:data-[size=small]:h-1", (checkedText || uncheckedText) && "w-auto min-w-[var(--svadmin-switch-width)] px-0.5", slotMap.classes.root, className)}
	style={slotMap.styles.root}
	onclick={toggle}
	{...restProps}
>
	{#if checkedText || uncheckedText}
		<span data-slot="switch-text" style={slotMap.styles.text} class={cn("svadmin-switch-text text-xs font-medium select-none leading-none", checked ? "ps-2 pe-6 text-primary-foreground" : "ps-6 pe-2 text-muted-foreground", slotMap.classes.text)}>
			{#if checked}
				{#if typeof checkedText === "string"}{checkedText}{:else if checkedText}{@render checkedText()}{/if}
			{:else}
				{#if typeof uncheckedText === "string"}{uncheckedText}{:else if uncheckedText}{@render uncheckedText()}{/if}
			{/if}
		</span>
	{/if}
	<span
		data-slot="switch-thumb"
		style={slotMap.styles.thumb}
		class={cn("bg-[var(--svadmin-switch-thumb-bg,var(--card))] svadmin-switch-thumb pointer-events-none absolute top-[var(--svadmin-switch-dot-inset)] start-[var(--svadmin-switch-dot-inset)] flex size-[var(--svadmin-switch-dot)] items-center justify-center rounded-full bg-primary-foreground shadow-none translate-x-0 transition-[transform,width] duration-[var(--svadmin-duration-1,100ms)] ease-[var(--svadmin-easing-standard,ease)] group-data-[state=checked]/switch:translate-x-[calc((var(--svadmin-switch-width)-var(--svadmin-switch-dot)-(var(--svadmin-switch-dot-inset)*2))*var(--svadmin-switch-dir,1))] in-data-[switch-type=round]:rounded-[var(--border-radius-small,2px)] in-data-[switch-type=line]:top-1/2 in-data-[switch-type=line]:mt-[calc(var(--svadmin-switch-dot)/-2)] in-data-[switch-type=line]:shadow-[var(--svadmin-shadow-control)] group-[:not(:disabled):not([data-loading=true]):active]/switch:w-[calc(var(--svadmin-switch-dot)+4px)] group-[:is([data-size=small]):not(:disabled):not([data-loading=true]):active]/switch:w-[calc(var(--svadmin-switch-dot)+3px)] group-[:is([data-state=checked]):not([data-with-text=true]):not(:disabled):not([data-loading=true]):active]/switch:[transform:translateX(calc(((var(--svadmin-switch-width)-var(--svadmin-switch-dot)-(var(--svadmin-switch-dot-inset)*2))-4px)*var(--svadmin-switch-dir,1)))] group-[:is([data-size=small][data-state=checked]):not([data-with-text=true]):not(:disabled):not([data-loading=true]):active]/switch:[transform:translateX(calc(((var(--svadmin-switch-width)-var(--svadmin-switch-dot)-(var(--svadmin-switch-dot-inset)*2))-3px)*var(--svadmin-switch-dir,1)))]", (checkedText || uncheckedText) && checked && "!start-auto !end-[var(--svadmin-switch-dot-inset)] !transform-none", slotMap.classes.thumb)}
	>
		{#if loading || pendingBeforeChange}
			<Loader2 class="size-2.5 animate-spin text-muted-foreground" aria-hidden="true" />
		{:else if checked && checkedIcon}
			{@render checkedIcon()}
		{:else if !checked && uncheckedIcon}
			{@render uncheckedIcon()}
		{/if}
	</span>
</button>
