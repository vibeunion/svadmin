<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import { MENU_CONTEXT_KEY, type MenuContextValue } from './Menu.svelte';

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
  const itemId = $derived(String(id ?? key ?? name ?? uid));
  const resolvedLabel = $derived(label ?? title ?? '');
  const isSelected = $derived(menuCtx ? menuCtx.selected === itemId : false);
  const isPopupMode = $derived(menuCtx?.isPopupMode ?? false);

  function handleClick(event: MouseEvent): void {
    if (disabled) {
      event.preventDefault();
      return;
    }
    menuCtx?.select(itemId, { id: itemId, label: resolvedLabel || itemId, href, disabled, badge });
    onclick?.(event);
  }
</script>

<li class={cn('svadmin-menu__item', menuCtx?.anatomy?.classes.item, className)} style={menuCtx?.anatomy?.styles.item} data-slot="menu-item" data-menu-item-id={itemId}>
  {#if href}
    <a
      class="svadmin-menu__link"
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
      {#if icon}<span class={cn("svadmin-menu__icon", menuCtx?.anatomy?.classes.icon)} style={menuCtx?.anatomy?.styles.icon}>{@render icon()}</span>{/if}
      <span class={cn("svadmin-menu__label", menuCtx?.anatomy?.classes.label)} style={menuCtx?.anatomy?.styles.label}>
        {#if children}{@render children()}{:else}{resolvedLabel}{/if}
      </span>
      {#if badge !== undefined}<span class="svadmin-menu__badge">{badge}</span>{/if}
    </a>
  {:else}
    <button
      type="button"
      class="svadmin-menu__link"
      data-selected={isSelected ? 'true' : undefined}
      data-disabled={disabled ? 'true' : undefined}
      aria-label={isPopupMode && resolvedLabel ? resolvedLabel : undefined}
      title={isPopupMode && resolvedLabel ? resolvedLabel : undefined}
      {disabled}
      onclick={handleClick}
      onkeydown={(event) => menuCtx?.handleKeydown(event, itemId, false, disabled)}
    >
      {#if icon}<span class={cn("svadmin-menu__icon", menuCtx?.anatomy?.classes.icon)} style={menuCtx?.anatomy?.styles.icon}>{@render icon()}</span>{/if}
      <span class={cn("svadmin-menu__label", menuCtx?.anatomy?.classes.label)} style={menuCtx?.anatomy?.styles.label}>
        {#if children}{@render children()}{:else}{resolvedLabel}{/if}
      </span>
      {#if badge !== undefined}<span class="svadmin-menu__badge">{badge}</span>{/if}
    </button>
  {/if}
  {#if menuCtx?.collapsed && resolvedLabel}
    <span class="svadmin-menu__tooltip" role="tooltip">{resolvedLabel}</span>
  {/if}
</li>
