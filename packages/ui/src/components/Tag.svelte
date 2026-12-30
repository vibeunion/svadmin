<script module lang="ts">
  export type { TagColor, TagShape, TagSize } from './tag-styles.js';
</script>

<script lang="ts">
  import { svadminComponentTokenClasses } from '../recipes.js';
  import { untrack, type Snippet } from 'svelte';
  import X from '@lucide/svelte/icons/x';
  import Loader2 from '@lucide/svelte/icons/loader-2';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { badgeVariants, type BadgeVariant } from './ui/badge/index.js';
  import { useComponentConfig } from './component-config.js';
  import {
    PRESET_TAG_COLOR_CLASSES,
    resolveTagSizeClass,
    type TagColor as ColorProp,
    type TagShape as ShapeProp,
    type TagSize as SizeProp,
  } from './tag-styles.js';

  interface Props {
    variant?: BadgeVariant;
    color?: ColorProp;
    size?: SizeProp;
    shape?: ShapeProp;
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
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Tag'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Tag'>>;
    children?: Snippet;
    onclose?: (event: MouseEvent) => void;
    onClose?: (event: MouseEvent) => void;
    afterClose?: () => void;
    onchange?: (checked: boolean) => void;
    onChange?: (checked: boolean) => void;
  }

  let {
    variant = 'secondary',
    color,
    size: sizeProp,
    shape = 'square',
    bordered: borderedProp,
    closable = false,
    checkable = false,
    checked: checkedProp,
    defaultChecked = false,
    visible: visibleProp,
    defaultVisible = true,
    disabled = false,
    loading = false,
    closeLabel = 'Remove tag',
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
  const size = $derived<SizeProp>(
    sizeProp ??
      (config.density === 'compact' || config.componentSize === 'sm'
        ? 'compact'
        : config.componentSize === 'mini'
          ? 'mini'
          : config.componentSize === 'lg'
            ? 'large'
            : 'default'),
  );
  const bordered = $derived(borderedProp ?? variant === 'outline');
  const resolvedVariant = $derived(checkable && checked && variant === 'secondary' ? 'default' : variant);

  const presetEntry = $derived(color ? PRESET_TAG_COLOR_CLASSES[color] : undefined);
  const customColorStyle = $derived.by(() => {
    if (!color || presetEntry) return undefined;
    const borderCss = bordered
      ? `color-mix(in srgb, ${color} 25%, transparent)`
      : 'transparent';
    return `background-color: color-mix(in srgb, ${color} 10%, transparent); color: ${color}; border-color: ${borderCss};`;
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
      component: 'Tag',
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
      'svadmin-tag inline-flex max-w-full items-center gap-1 border font-normal transition-colors',
      svadminComponentTokenClasses.tag,
      shape === 'round' ? 'rounded-full px-2.5' : 'rounded-[2px]',
      resolveTagSizeClass(size),
      checkable && !color
        ? checked
          ? 'border-transparent bg-[var(--primary-light-1,var(--accent))] font-medium text-primary'
          : 'border-transparent bg-transparent text-foreground hover:bg-[var(--svadmin-fill-2)]'
        : presetEntry
          ? cn(presetEntry.fill, bordered ? presetEntry.border : 'border-transparent')
          : !color
            ? cn(badgeVariants({ variant: resolvedVariant }), !bordered && 'border-transparent')
            : !bordered && 'border-transparent',
      disabled && 'is-disabled text-[var(--svadmin-text-4)] opacity-100',
      anatomy.classes.root,
      className,
    )}
    style={joinInlineStyles(customColorStyle, styleProp, anatomy.styles.root)}
    data-slot="tag"
    data-size={size}
    data-shape={shape !== 'square' ? shape : undefined}
    data-bordered={bordered ? undefined : 'false'}
    data-color={color}
    data-loading={loading ? 'true' : undefined}
    data-checked={checkable ? String(checked) : undefined}
  >
    {#if loading}
      <Loader2
        size={12}
        class={cn('svadmin-tag__icon me-0.5 shrink-0 animate-spin', anatomy.classes.icon)}
        style={anatomy.styles.icon}
        aria-hidden="true"
      />
    {:else if icon}
      <span
        class={cn('svadmin-tag__icon me-0.5 flex shrink-0 items-center', anatomy.classes.icon)}
        style={anatomy.styles.icon}
        aria-hidden="true"
      >
        {@render icon()}
      </span>
    {/if}
    {#if checkable}
      <button
        type="button"
        class="svadmin-tag__control inline-flex min-w-0 items-center justify-center truncate border-0 bg-transparent p-0 text-start font-inherit text-inherit leading-inherit cursor-pointer focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring/50 disabled:cursor-not-allowed"
        aria-pressed={checked}
        disabled={disabled || loading}
        onclick={handleCheck}
      >
        {@render children?.()}
      </button>
    {:else}
      <span class="svadmin-tag__label min-w-0 truncate">{@render children?.()}</span>
    {/if}
    {#if closable}
      <button
        type="button"
        class={cn(
          'svadmin-tag__close -me-1 inline-flex size-4 shrink-0 items-center justify-center rounded-full border-0 bg-transparent p-0 text-inherit transition-colors hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring/50 disabled:cursor-not-allowed cursor-pointer',
          anatomy.classes.close,
        )}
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
