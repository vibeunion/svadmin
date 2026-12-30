<script lang="ts" module>
	import { cn, type WithElementRef } from "../../../utils.js";
	import {
		joinInlineStyles,
		resolveSemanticAnatomy,
		type SemanticSlotResolver,
		type SemanticSlotsFor,
	} from "../../../semantic-anatomy.js";
	import type { Snippet } from "svelte";
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
	import {
		buttonVariants as resolveButtonVariants,
		type ButtonSize as ButtonSizeValue,
		type ButtonVariant as ButtonVariantValue,
	} from "./button-variants.js";

	export { buttonVariants, type ButtonSize, type ButtonVariant } from "./button-variants.js";

	export type ButtonShape = "square" | "round" | "circle";
	export type ButtonStatus = "normal" | "warning" | "danger" | "success";
	/** Emphasis alias: 让 `primary` / `text` 这类语义直接落在 variant 上，同时不占用 HTML `type`。 */
	export type ButtonEmphasisType = "primary" | "secondary" | "dashed" | "outline" | "text";

	type ButtonElementAttributes = HTMLButtonAttributes & HTMLAnchorAttributes;

	export type ButtonProps = WithElementRef<
		ButtonElementAttributes,
		HTMLButtonElement | HTMLAnchorElement
	> & {
			variant?: ButtonVariantValue;
			size?: ButtonSizeValue | "mini" | "small" | "large";
			loading?: boolean;
			loadingFixedWidth?: boolean;
			icon?: Snippet;
			iconPosition?: "start" | "end";
			shape?: ButtonShape;
			status?: ButtonStatus;
			long?: boolean;
			block?: boolean;
			/** 原生 type 保持 HTML 语义；强调语义统一走 `emphasis`。 */
			type?: "button" | "submit" | "reset";
			emphasis?: ButtonEmphasisType;
			disabledReason?: string;
			disabledReasonDisplay?: "tooltip" | "inline";
			disabledReasonSide?: "top" | "bottom" | "left" | "right";
			restrictionClass?: string;
			restrictionStyle?: string;
			/** W3C Open UI Invoker Commands 目标元素 ID (`commandfor`)。 */
			commandfor?: string;
			/** W3C Open UI Invoker Commands 动作类型 (`show-modal` | `close` | `toggle-popover` 等)。 */
			command?: import("../../../invoker-commands.js").InvokerCommandType;
			wave?: boolean;
			classNames?: SemanticSlotResolver<SemanticSlotsFor<"Button">>;
			styles?: SemanticSlotResolver<SemanticSlotsFor<"Button">>;
		};
</script>

<script lang="ts">
	import { getContext } from "svelte";
	import * as Tooltip from "../tooltip/index.js";
	import { Loader2 } from "@lucide/svelte";
	import { dispatchInvokerCommandFallback, shouldUseNativeInvokerForTarget } from "../../../invoker-commands.js";
	import { waveFeedback } from "../../../wave-feedback.js";
	import { useComponentConfig } from "../../component-config.js";
	import { useOptionalDeclarativeFormContext } from "../../form-context.svelte.js";

	interface ButtonGroupContext {
		readonly size?: ButtonSizeValue | "mini" | "small" | "large";
		readonly variant?: string;
		readonly status?: ButtonStatus;
		readonly disabled?: boolean;
		readonly shape?: ButtonShape;
	}

	const BUTTON_VARIANTS = new Set(["default", "outline", "secondary", "ghost", "destructive", "link", "dashed", "text"]);
	const BUTTON_SIZES = new Set(["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"]);

	const SIZE_ALIASES: Record<string, ButtonSizeValue> = {
		mini: "xs",
		small: "sm",
		large: "lg",
	};

	const EMPHASIS_TYPE_MAP: Record<string, ButtonVariantValue> = {
		primary: "default",
		secondary: "secondary",
		dashed: "dashed",
		outline: "outline",
		text: "text",
	};

	function readButtonVariant(value: unknown): ButtonVariantValue | undefined {
		if (typeof value !== "string") return undefined;
		if (BUTTON_VARIANTS.has(value)) return value as ButtonVariantValue;
		if (value in EMPHASIS_TYPE_MAP) return EMPHASIS_TYPE_MAP[value];
		return undefined;
	}

	function readButtonSize(value: unknown): ButtonSizeValue | undefined {
		if (typeof value !== "string") return undefined;
		if (BUTTON_SIZES.has(value)) return value as ButtonSizeValue;
		if (value in SIZE_ALIASES) return SIZE_ALIASES[value];
		return undefined;
	}

	const uid = $props.id();
	let {
		class: className,
		style: styleProp,
		variant: variantProp,
		size: sizeProp,
		loading = false,
		loadingFixedWidth = false,
		icon,
		iconPosition = "start",
		shape: shapeProp,
		status: statusProp,
		long = false,
		block = false,
		ref = $bindable(null),
		href = undefined,
		type: typeProp = "button",
		emphasis,
		disabled: disabledProp,
		disabledReason = "",
		disabledReasonDisplay = "tooltip",
		disabledReasonSide = "top",
		restrictionClass,
		restrictionStyle,
		commandfor,
		command,
		wave: waveProp,
		classNames,
		styles,
		children,
		"aria-describedby": ariaDescribedBy,
		...restProps
	}: ButtonProps = $props();

	const emphasisVariant = $derived(emphasis ? EMPHASIS_TYPE_MAP[emphasis] : undefined);
	const htmlType = $derived((typeProp ?? "button") as "button" | "submit" | "reset");

	const config = useComponentConfig();
	const formCtx = useOptionalDeclarativeFormContext();
	const groupContext = getContext<ButtonGroupContext | undefined>("svadmin-button-group");
	const buttonDefaults = $derived(config.componentDefaults['Button'] ?? {});
	const groupVariant = $derived(readButtonVariant(groupContext?.variant));
	const baseVariant = $derived(variantProp ?? emphasisVariant ?? groupVariant ?? readButtonVariant(buttonDefaults['variant']) ?? "default");
	const status = $derived<ButtonStatus>(statusProp ?? groupContext?.status ?? "normal");
	const shape = $derived<ButtonShape | undefined>(shapeProp ?? groupContext?.shape);
	const disabled = $derived(disabledProp ?? groupContext?.disabled ?? formCtx?.disabled() ?? config.componentDisabled);
	const variant = $derived(status === "danger" && baseVariant === "default" ? "destructive" : baseVariant);
	const size = $derived(
		readButtonSize(sizeProp)
		?? readButtonSize(groupContext?.size)
		?? readButtonSize(buttonDefaults['size'])
		?? (config.componentSize === "mini" ? "xs" : (config.density === "compact" || config.componentSize === "sm" ? "sm" : config.componentSize === "lg" ? "lg" : "default"))
	);

	let autoSpaceTwoCjk = $state(false);
	let idleWidthPx = $state(0);
	$effect(() => {
		if (!config.autoInsertSpaceInButton || !ref) {
			autoSpaceTwoCjk = false;
			return;
		}
		const text = (ref.textContent ?? "").trim();
		autoSpaceTwoCjk = /^[\u4e00-\u9fa5]{2}$/.test(text);
	});
	$effect(() => {
		if (!loadingFixedWidth || !ref || loading) return;
		const measured = ref.getBoundingClientRect().width || ref.offsetWidth;
		if (measured > 0) idleWidthPx = measured;
	});

	const restriction = $derived((disabledReason ?? "").trim());
	const isDisabled = $derived(Boolean(disabled || loading || restriction));
	const restrictionId = `svadmin-button-restriction-${uid}`;
	const describedBy = $derived(
		[ariaDescribedBy, restriction ? restrictionId : ""].filter(Boolean).join(" ") || undefined,
	);

	const isFullWidth = $derived(long || block);
	const shapeClasses = $derived(
		shape === "round"
			? "rounded-full px-4"
			: shape === "circle"
				? "rounded-full p-0 aspect-square justify-center"
				: ""
	);

	const anatomy = $derived(
		resolveSemanticAnatomy({
			component: "Button",
			props: {
				variant,
				size,
				status,
				shape,
				loading,
				disabled: isDisabled,
				block: isFullWidth,
			},
			configClassNames: config.semanticClassNames,
			configStyles: config.semanticStyles,
			classNames,
			styles,
		})
	);

	const rootStyle = $derived(
		joinInlineStyles(
			loading && loadingFixedWidth && idleWidthPx > 0 ? `width: ${idleWidthPx}px` : undefined,
			typeof styleProp === "string" ? styleProp : undefined,
			anatomy.styles.root,
		)
	);

	function restrictionTriggerProps(props: Record<string, unknown>): Record<string, unknown> {
		const { type: _type, role: _role, disabled: _disabled, href: _href, ...next } = props;
		return next;
	}
</script>

{#snippet control()}
	{#if href}
		<a
			bind:this={ref}
			data-slot="button"
			data-variant={variant}
			data-size={size}
			data-shape={shape || undefined}
			data-status={status !== "normal" ? status : undefined}
			data-loading={loading ? "true" : undefined}
			data-loading-fixed-width={loadingFixedWidth ? "true" : undefined}
			data-auto-space={autoSpaceTwoCjk ? "true" : undefined}
			style={rootStyle}
			class={cn(
				resolveButtonVariants({ variant, size }),
				"motion-safe:data-[svadmin-wave=active]:animate-sv-wave-pulse data-[variant=ghost]:[box-shadow:none] data-[variant=link]:[box-shadow:none] data-[variant=text]:[box-shadow:none] data-[variant=dashed]:[box-shadow:none]",
				isFullWidth && "w-full",
				shapeClasses,
				anatomy.classes.root,
				className
			)}
			href={isDisabled ? undefined : href}
			aria-disabled={isDisabled ? true : undefined}
			aria-busy={loading ? true : undefined}
			role={isDisabled ? "link" : undefined}
			tabindex={isDisabled ? -1 : undefined}
			aria-describedby={describedBy}
			{...restProps}
			onclick={(event) => {
				if (isDisabled) {
					event.preventDefault();
					event.stopImmediatePropagation();
					return;
				}
				restProps.onclick?.(event);
			}}
		>
			{#if loading && iconPosition === "start"}
				<Loader2 class={cn("animate-spin shrink-0", size === "xs" || size === "icon-xs" ? "size-3" : "size-3.5")} aria-hidden="true" />
			{:else if icon && iconPosition === "start"}
				<span class={cn("svadmin-button__icon inline-flex shrink-0 items-center", anatomy.classes.icon)} style={anatomy.styles.icon} aria-hidden="true">{@render icon()}</span>
			{/if}
			{#if !(loading && loadingFixedWidth && idleWidthPx === 0 && !children)}
				{@render children?.()}
			{/if}
			{#if loading && iconPosition === "end"}
				<Loader2 class={cn("animate-spin shrink-0", size === "xs" || size === "icon-xs" ? "size-3" : "size-3.5")} aria-hidden="true" />
			{:else if icon && iconPosition === "end"}
				<span class={cn("svadmin-button__icon inline-flex shrink-0 items-center", anatomy.classes.icon)} style={anatomy.styles.icon} aria-hidden="true">{@render icon()}</span>
			{/if}
		</a>
	{:else}
		<button
			bind:this={ref}
			use:waveFeedback={{ enabled: waveProp ?? config.wave, disabled: isDisabled || variant === "link" || variant === "text" || variant === "ghost", motion: config.motion }}
			data-slot="button"
			data-variant={variant}
			data-size={size}
			data-shape={shape || undefined}
			data-status={status !== "normal" ? status : undefined}
			data-loading={loading ? "true" : undefined}
			data-loading-fixed-width={loadingFixedWidth ? "true" : undefined}
			data-auto-space={autoSpaceTwoCjk ? "true" : undefined}
			style={rootStyle}
			class={cn(
				resolveButtonVariants({ variant, size }),
				"motion-safe:data-[svadmin-wave=active]:animate-sv-wave-pulse data-[variant=ghost]:[box-shadow:none] data-[variant=link]:[box-shadow:none] data-[variant=text]:[box-shadow:none] data-[variant=dashed]:[box-shadow:none]",
				isFullWidth && "w-full",
				shapeClasses,
				anatomy.classes.root,
				className
			)}
			type={htmlType}
			disabled={isDisabled}
			aria-busy={loading ? true : undefined}
			aria-describedby={describedBy}
			commandfor={commandfor}
			command={command}
			{...restProps}
			onclick={(event) => {
				if (isDisabled) return;
				restProps.onclick?.(event);
				if (!event.defaultPrevented && commandfor && command && !shouldUseNativeInvokerForTarget(commandfor, command)) {
					dispatchInvokerCommandFallback(commandfor, command, event.currentTarget);
				}
			}}
		>
			{#if loading && iconPosition === "start"}
				<Loader2 class={cn("animate-spin shrink-0", size === "xs" || size === "icon-xs" ? "size-3" : "size-3.5")} aria-hidden="true" />
			{:else if icon && iconPosition === "start"}
				<span class={cn("svadmin-button__icon inline-flex shrink-0 items-center", anatomy.classes.icon)} style={anatomy.styles.icon} aria-hidden="true">{@render icon()}</span>
			{/if}
			{@render children?.()}
			{#if loading && iconPosition === "end"}
				<Loader2 class={cn("animate-spin shrink-0", size === "xs" || size === "icon-xs" ? "size-3" : "size-3.5")} aria-hidden="true" />
			{:else if icon && iconPosition === "end"}
				<span class={cn("svadmin-button__icon inline-flex shrink-0 items-center", anatomy.classes.icon)} style={anatomy.styles.icon} aria-hidden="true">{@render icon()}</span>
			{/if}
		</button>
	{/if}
{/snippet}

{#if restriction && disabledReasonDisplay === "inline"}
	<span
		data-slot="button-restriction"
		data-disabled-reason={restriction}
		role="group"
		aria-label={restProps["aria-label"]}
		aria-labelledby={restProps["aria-labelledby"]}
		aria-describedby={describedBy}
		class={cn("relative", anatomy.classes.restriction, restrictionClass)}
		style={joinInlineStyles("display: inline-flex; flex-direction: column; align-items: flex-start; gap: .375rem; min-width: 0; max-width: 100%", restrictionStyle, anatomy.styles.restriction)}
	>
		{@render control()}
		<span id={restrictionId} data-slot="button-restriction-description" class="text-sm leading-[1.4] [overflow-wrap:anywhere]">{restriction}</span>
	</span>
{:else if restriction}
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				{@const triggerProps = restrictionTriggerProps(props as Record<string, unknown>)}
				<span
					{...triggerProps}
					data-slot="button-restriction"
					data-disabled-reason={restriction}
					role="group"
					aria-label={restProps["aria-label"]}
					aria-labelledby={restProps["aria-labelledby"]}
					class={cn("relative", anatomy.classes.restriction, restrictionClass)}
					style={joinInlineStyles("position: relative; display: inline-flex; max-width: 100%", restrictionStyle, anatomy.styles.restriction)}
					aria-describedby={[triggerProps["aria-describedby"], describedBy].filter(Boolean).join(" ") || undefined}
				>
					{@render control()}
					<span id={restrictionId} class="sr-only">{restriction}</span>
				</span>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content side={disabledReasonSide} sideOffset={6}>{restriction}</Tooltip.Content>
	</Tooltip.Root>
{:else}
	{@render control()}
{/if}
