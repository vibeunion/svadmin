<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import { MENU_CONTEXT_KEY, MENU_DEPTH_KEY, type MenuContextValue } from './Menu.svelte';

  interface Props {
    id?: string | undefined;
    key?: string | undefined;
    name?: string | undefined;
    title?: string | undefined;
    label?: string | undefined;
    href?: string | undefined;
    disabled?: boolean | undefined;
    badge?: string | number | undefined;
    icon?: Snippet | undefined;
    class?: string | undefined;
    onclick?: ((event: MouseEvent) => void) | undefined;
    children?: Snippet | undefined;
  }

  const uid = $props.id();

  let {
    id,
    key,
    name,
    title,
    label,
    href,
    disabled = false,
    badge,
    icon,
    class: className = '',
    onclick,
    children,
  }: Props = $props();

  const menuCtx = getContext<MenuContextValue | undefined>(MENU_CONTEXT_KEY);
  const depth = getContext<number | undefined>(MENU_DEPTH_KEY) ?? 0;
  const itemId = $derived(String(id ?? key ?? name ?? uid));
  const resolvedLabel = $derived(label ?? title ?? '');
  const isSelected = $derived(menuCtx ? menuCtx.selected === itemId : false);
  const isPopupMode = $derived(menuCtx?.isPopupMode ?? false);

  const linkClass = $derived(
    menuCtx
      ? menuCtx.getLinkClass(isSelected, disabled, depth)
      : cn(
          'svadmin-menu__link flex min-h-10 w-full items-center gap-sv-2 rounded-sm border-0 bg-transparent px-sv-3 text-start text-sv-body no-underline',
          disabled
            ? 'cursor-not-allowed text-[var(--svadmin-text-4)]'
            : isSelected
              ? 'cursor-pointer bg-[var(--svadmin-fill-2,var(--muted))] font-medium text-primary'
              : 'cursor-pointer text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground',
        ),
  );
  const iconClass = $derived(cn('svadmin-menu__icon', menuCtx?.iconBaseClass ?? 'inline-flex flex-none', menuCtx?.anatomy?.classes.icon));
  const labelClass = $derived(cn('svadmin-menu__label', menuCtx ? menuCtx.getLabelClass(depth) : 'min-w-0 truncate', menuCtx?.anatomy?.classes.label));
  const badgeClass = $derived(
    menuCtx
      ? menuCtx.getBadgeClass(depth)
      : 'svadmin-menu__badge ms-auto rounded-full bg-muted px-sv-2 text-sv-caption text-muted-foreground',
  );

  function handleClick(event: MouseEvent): void {
    if (disabled) {
      event.preventDefault();
      return;
    }
    menuCtx?.select(itemId, { id: itemId, label: resolvedLabel || itemId, href, disabled, badge });
    onclick?.(event);
  }
</script>

<li
  class={cn('svadmin-menu__item', menuCtx?.getItemClass() ?? 'min-w-0', menuCtx?.anatomy?.classes.item, className)}
  style={menuCtx?.anatomy?.styles.item}
  data-slot="menu-item"
  data-menu-item-id={itemId}
>
  {#if href}
    <a
      class={linkClass}
      data-selected={isSelected ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      aria-current={isSelected ? 'page' : undefined}
      aria-disabled={disabled ? 'true' : undefined}
      aria-label={isPopupMode && resolvedLabel ? resolvedLabel : undefined}
      title={isPopupMode && resolvedLabel ? resolvedLabel : undefined}
      {href}
      onclick={handleClick}
      onkeydown={(event) => menuCtx?.handleKeydown(event, itemId, false, disabled)}
    >
      {#if icon}<span class={iconClass} style={menuCtx?.anatomy?.styles.icon}>{@render icon()}</span>{/if}
      <span class={labelClass} style={menuCtx?.anatomy?.styles.label}>
        {#if children}{@render children()}{:else}{resolvedLabel}{/if}
      </span>
      {#if badge !== undefined}<span class={badgeClass}>{badge}</span>{/if}
    </a>
  {:else}
    <button
      type="button"
      class={linkClass}
      data-selected={isSelected ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      aria-label={isPopupMode && resolvedLabel ? resolvedLabel : undefined}
      title={isPopupMode && resolvedLabel ? resolvedLabel : undefined}
      {disabled}
      onclick={handleClick}
      onkeydown={(event) => menuCtx?.handleKeydown(event, itemId, false, disabled)}
    >
      {#if icon}<span class={iconClass} style={menuCtx?.anatomy?.styles.icon}>{@render icon()}</span>{/if}
      <span class={labelClass} style={menuCtx?.anatomy?.styles.label}>
        {#if children}{@render children()}{:else}{resolvedLabel}{/if}
      </span>
      {#if badge !== undefined}<span class={badgeClass}>{badge}</span>{/if}
    </button>
  {/if}
  {#if menuCtx?.collapsed && depth === 0 && resolvedLabel}
    <span class={menuCtx.tooltipBaseClass} role="tooltip">{resolvedLabel}</span>
  {/if}
</li>
