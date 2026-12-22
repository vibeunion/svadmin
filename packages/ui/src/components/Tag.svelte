<script lang="ts">
  import { untrack, type Snippet } from "svelte";
  import X from "@lucide/svelte/icons/x";
  import Loader2 from "@lucide/svelte/icons/loader-2";
  import { cn } from "../utils.js";
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from "../semantic-anatomy.js";
  import { badgeVariants, type BadgeVariant } from "./ui/badge/index.js";
  import { useComponentConfig } from "./component-config.js";

  export type TagColor =
    | "red"
    | "orangered"
    | "orange"
    | "gold"
    | "yellow"
    | "lime"
    | "green"
    | "cyan"
    | "blue"
    | "brandblue"
    | "purple"
    | "pinkpurple"
    | "magenta"
    | "gray"
    | string;

  export type TagSize = "mini" | "small" | "default" | "large" | "compact";
  export type TagShape = "square" | "round";

  interface Props {
    variant?: BadgeVariant;
    color?: TagColor;
    size?: TagSize;
    shape?: TagShape;
    bordered?: boolean;
    closable?: boolean;
    checkable?: boolean;
    checked?: boolean;
    defaultChecked?: boolean;
    visible?: boolean;
    defaultVisible?: boolean;
    disabled?: boolean;
    loading?: boolean;
    closeLabel?: string;
    icon?: Snippet;
    class?: string;
    style?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<"Tag">>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<"Tag">>;
    children?: Snippet;
    onclose?: (event: MouseEvent) => void;
    onClose?: (event: MouseEvent) => void;
    afterClose?: () => void;
    onchange?: (checked: boolean) => void;
    onChange?: (checked: boolean) => void;
  }

  let {
    variant = "secondary",
    color,
    size: sizeProp,
    shape = "square",
    bordered: borderedProp,
    closable = false,
    checkable = false,
    checked: checkedProp,
    defaultChecked = false,
    visible: visibleProp,
    defaultVisible = true,
    disabled = false,
    loading = false,
    closeLabel = "Remove tag",
    icon,
    class: className,
    style: styleProp,
    classNames,
    styles,
    children,
    onclose,
    onClose,
    afterClose,
    onchange,
    onChange,
  }: Props = $props();

  let innerChecked = $state(untrack(() => defaultChecked));
  const checked = $derived(checkedProp !== undefined ? checkedProp : innerChecked);

  let innerVisible = $state(untrack(() => defaultVisible));
  const visible = $derived(visibleProp !== undefined ? visibleProp : innerVisible);

  const config = useComponentConfig();
  const size = $derived(
    sizeProp
      ?? (config.density === "compact" || config.componentSize === "sm"
        ? "compact"
        : config.componentSize === "mini"
          ? "mini"
          : config.componentSize === "lg"
            ? "large"
            : "default"),
  );
  const bordered = $derived(borderedProp ?? variant === "outline");
  const resolvedVariant = $derived(checkable && checked && variant === "secondary" ? "default" : variant);

  const PRESET_TAG_COLORS = new Set([
    "red",
    "orangered",
    "orange",
    "gold",
    "yellow",
    "lime",
    "green",
    "cyan",
    "blue",
    "brandblue",
    "purple",
    "pinkpurple",
    "magenta",
    "gray",
  ]);

  const isPresetColor = $derived(Boolean(color && PRESET_TAG_COLORS.has(color)));
  const customColorStyle = $derived.by(() => {
    if (!color || isPresetColor) return undefined;
    return `background-color: color-mix(in srgb, ${color} 10%, transparent); color: ${color}; border-color: color-mix(in srgb, ${color} 25%, transparent);`;
  });

  function handleCheck(): void {
    if (disabled || loading) return;
    const next = !checked;
    if (checkedProp === undefined) {
      innerChecked = next;
    }
    onchange?.(next);
    onChange?.(next);
  }

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: "Tag",
      props: { variant: resolvedVariant, color, size, shape, bordered, closable, checkable, checked, disabled, loading },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  function handleClose(event: MouseEvent): void {
    if (disabled || loading) return;
    if (visibleProp === undefined) {
      innerVisible = false;
    }
    onclose?.(event);
    onClose?.(event);
    afterClose?.();
  }
</script>

{#if visible}
<span
  class={cn(
    !color && badgeVariants({ variant: resolvedVariant }),
    color === "blue" && "text-primary",
    color && bordered && "border",
    !bordered && "border-transparent",
    shape === "round" && "rounded-full px-2.5",
    "svadmin-tag inline-flex items-center",
    anatomy.classes.root,
    className
  )}
  style={joinInlineStyles(customColorStyle, styleProp, anatomy.styles.root)}
  class:is-disabled={disabled}
  data-slot="tag"
  data-size={size}
  data-shape={shape !== "square" ? shape : undefined}
  data-bordered={bordered ? undefined : "false"}
  data-color={color}
  data-loading={loading ? "true" : undefined}
  data-checked={checkable ? String(checked) : undefined}
>
  {#if loading}
    <Loader2 size={12} class={cn("svadmin-tag__icon shrink-0 me-1 animate-spin", anatomy.classes.icon)} style={anatomy.styles.icon} aria-hidden="true" />
  {:else if icon}
    <span class={cn("svadmin-tag__icon shrink-0 me-1 flex items-center", anatomy.classes.icon)} style={anatomy.styles.icon} aria-hidden="true">
      {@render icon()}
    </span>
  {/if}
  {#if checkable}
    <button
      type="button"
      class="svadmin-tag__control"
      aria-pressed={checked}
      disabled={disabled || loading}
      onclick={handleCheck}
    >
      {@render children?.()}
    </button>
  {:else}
    <span class="svadmin-tag__label">{@render children?.()}</span>
  {/if}
  {#if closable}
    <button
      type="button"
      class={cn("svadmin-tag__close", anatomy.classes.close)}
      style={anatomy.styles.close}
      aria-label={closeLabel}
      disabled={disabled || loading}
      onclick={handleClose}
    >
      <X size={12} aria-hidden="true" />
    </button>
  {/if}
</span>
{/if}

<style>
  .svadmin-tag { gap: 0.25rem; max-width: 100%; min-height: 24px; padding-inline: 8px; border-radius: 2px; font-weight: 500; font-size: 0.75rem; }
  .svadmin-tag[data-size="mini"],
  .svadmin-tag[data-size="compact"] { min-height: 20px; font-size: 0.75rem; padding-inline: 6px; }
  .svadmin-tag[data-size="small"] { min-height: 22px; font-size: 0.75rem; padding-inline: 8px; }
  .svadmin-tag[data-size="default"] { min-height: 24px; font-size: 0.75rem; padding-inline: 8px; }
  .svadmin-tag[data-size="large"] { min-height: 32px; font-size: 0.875rem; padding-inline: 10px; }
  .svadmin-tag[data-color="red"] { background: var(--color-red-1); color: var(--color-red-6); border-color: var(--color-red-3); }
  .svadmin-tag[data-color="orangered"] { background: var(--color-orangered-1); color: var(--color-orangered-6); border-color: var(--color-orangered-3); }
  .svadmin-tag[data-color="orange"] { background: var(--color-orange-1); color: var(--color-orange-6); border-color: var(--color-orange-3); }
  .svadmin-tag[data-color="gold"] { background: var(--color-gold-1); color: var(--color-gold-7); border-color: var(--color-gold-3); }
  .svadmin-tag[data-color="yellow"] { background: var(--color-yellow-1); color: var(--color-yellow-7); border-color: var(--color-yellow-3); }
  .svadmin-tag[data-color="lime"] { background: var(--color-lime-1); color: var(--color-lime-7); border-color: var(--color-lime-3); }
  .svadmin-tag[data-color="green"] { background: var(--color-green-1); color: var(--color-green-6); border-color: var(--color-green-3); }
  .svadmin-tag[data-color="cyan"] { background: var(--color-cyan-1); color: var(--color-cyan-7); border-color: var(--color-cyan-3); }
  .svadmin-tag[data-color="blue"] { background: var(--color-blue-1); color: var(--color-blue-6); border-color: var(--color-blue-3); }
  .svadmin-tag[data-color="brandblue"] { background: var(--color-brandblue-1); color: var(--color-brandblue-6); border-color: var(--color-brandblue-3); }
  .svadmin-tag[data-color="purple"] { background: var(--color-purple-1); color: var(--color-purple-6); border-color: var(--color-purple-3); }
  .svadmin-tag[data-color="pinkpurple"] { background: var(--color-pinkpurple-1); color: var(--color-pinkpurple-6); border-color: var(--color-pinkpurple-3); }
  .svadmin-tag[data-color="magenta"] { background: var(--color-magenta-1); color: var(--color-magenta-6); border-color: var(--color-magenta-3); }
  .svadmin-tag[data-color="gray"] { background: var(--svadmin-fill-2, var(--muted)); color: var(--foreground); border-color: var(--border); }
  .svadmin-tag[data-bordered="false"] { border-color: transparent; }
  .svadmin-tag.is-disabled { opacity: 1; color: var(--svadmin-text-4); }
  .svadmin-tag__label { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .svadmin-tag__control,
  .svadmin-tag__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    line-height: inherit;
    cursor: pointer;
  }
  .svadmin-tag__control {
    min-width: 0;
    padding: 0;
    text-align: start;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .svadmin-tag__control:focus-visible,
  .svadmin-tag__close:focus-visible {
    outline: var(--svadmin-focus-width) solid color-mix(in oklch, var(--ring) 48%, transparent);
    outline-offset: var(--svadmin-focus-offset);
    border-radius: var(--radius-sm);
  }
  .svadmin-tag__control:disabled,
  .svadmin-tag__close:disabled { cursor: not-allowed; }
  .svadmin-tag__close {
    flex: 0 0 auto;
    width: 1rem;
    height: 1rem;
    margin-inline-end: -0.25rem;
    border-radius: var(--radius-sm);
  }
  .svadmin-tag__close:hover:not(:disabled) { background: color-mix(in srgb, currentColor 14%, transparent); }
</style>
