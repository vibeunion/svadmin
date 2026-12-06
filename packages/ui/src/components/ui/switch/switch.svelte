<script lang="ts">
	import { cn, type WithElementRef } from "../../../utils.js";
	import type { HTMLButtonAttributes } from "svelte/elements";
	import type { Snippet } from "svelte";
	import { Loader2 } from "@lucide/svelte";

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
		disabled = false,
		loading = false,
		size: sizeProp = "default",
		checkedText,
		uncheckedText,
		checkedIcon,
		uncheckedIcon,
		onCheckedChange,
		onChange,
		onchange,
		class: className,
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

	const size = $derived.by(() => {
		if (sizeProp === "small" || sizeProp === "mini") return "small";
		return "default";
	});

	const inactive = $derived(disabled || loading || pendingBeforeChange);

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
	disabled={inactive}
	class={cn("svadmin-switch", (checkedText || uncheckedText) && "svadmin-switch--with-text", className)}
	onclick={toggle}
	{...restProps}
>
	{#if checkedText || uncheckedText}
		<span class={cn("svadmin-switch-text text-xs font-medium select-none leading-none", checked ? "pl-2 pr-6 text-primary-foreground" : "pl-6 pr-2 text-muted-foreground")}>
			{#if checked}
				{#if typeof checkedText === "string"}{checkedText}{:else if checkedText}{@render checkedText()}{/if}
			{:else}
				{#if typeof uncheckedText === "string"}{uncheckedText}{:else if uncheckedText}{@render uncheckedText()}{/if}
			{/if}
		</span>
	{/if}
	<span
		class="svadmin-switch-thumb flex items-center justify-center"
	>
		{#if loading}
			<Loader2 class="size-2.5 animate-spin text-muted-foreground" aria-hidden="true" />
		{:else if checked && checkedIcon}
			{@render checkedIcon()}
		{:else if !checked && uncheckedIcon}
			{@render uncheckedIcon()}
		{/if}
	</span>
</button>
