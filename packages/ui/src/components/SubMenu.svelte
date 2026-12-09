<script lang="ts">
  import { getContext, onDestroy, setContext, untrack, type Snippet } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { MENU_CONTEXT_KEY, MENU_DEPTH_KEY, MENU_PARENT_ID_KEY, type MenuContextValue } from './Menu.svelte';

  interface Props {
    id?: string | undefined;
    key?: string | undefined;
    name?: string | undefined;
    title?: string | Snippet | undefined;
    label?: string | undefined;
    disabled?: boolean | undefined;
    defaultOpen?: boolean | undefined;
    icon?: Snippet | undefined;
    expandIcon?: Snippet | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  const uid = $props.id();

  let {
    id,
    key,
    name,
    title,
    label,
    disabled = false,
    defaultOpen = false,
    icon,
    expandIcon,
    class: className = '',
    children,
  }: Props = $props();

  const menuCtx = getContext<MenuContextValue | undefined>(MENU_CONTEXT_KEY);
  const parentDepth = getContext<number | undefined>(MENU_DEPTH_KEY) ?? 0;
  const parentSubId = getContext<string | undefined>(MENU_PARENT_ID_KEY);
  setContext(MENU_DEPTH_KEY, parentDepth + 1);

  const subId = $derived(String(id ?? key ?? name ?? uid));
  setContext(MENU_PARENT_ID_KEY, untrack(() => subId));
  let unregisterSubMenu: (() => void) | undefined;
  $effect(() => {
    unregisterSubMenu?.();
    unregisterSubMenu = menuCtx?.registerSubMenu?.(subId, parentSubId);
  });
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  onDestroy(() => {
    unregisterSubMenu?.();
    if (hoverTimer) clearTimeout(hoverTimer);
  });

  const resolvedLabel = $derived(typeof title === 'string' ? title : (label ?? ''));
  let localOpen = $state(untrack(() => defaultOpen));
  const isOpen = $derived(menuCtx ? menuCtx.isOpen(subId) : localOpen);
  const isPopupMode = $derived(menuCtx?.isPopupMode ?? false);
  const levelIndent = $derived(menuCtx?.levelIndent ?? 16);
  const mode = $derived(menuCtx?.mode ?? 'vertical');
  const hoverOpenEnabled = $derived(isPopupMode || mode === 'horizontal');

  function handleToggle(): void {
    if (disabled) return;
    if (menuCtx) {
      menuCtx.toggle(subId, disabled, true);
    } else {
      localOpen = !localOpen;
    }
  }

  function handleSetOpen(next: boolean): void {
    if (disabled) return;
    if (menuCtx) {
      menuCtx.setOpen(subId, next, disabled, true);
    } else {
      localOpen = next;
    }
  }

  function scheduleFlyoutOpen(): void {
    if (!hoverOpenEnabled || disabled) return;
    if (hoverTimer) clearTimeout(hoverTimer);
    const delay = menuCtx?.hoverOpenDelay ?? 90;
    if (delay <= 0) {
      handleSetOpen(true);
      return;
    }
    hoverTimer = setTimeout(() => {
      hoverTimer = undefined;
      handleSetOpen(true);
    }, delay);
  }

  function closeFlyout(event: PointerEvent | FocusEvent): void {
    if (!hoverOpenEnabled || !(event.currentTarget instanceof HTMLElement)) return;
    const owner = event.currentTarget;
    if (event.relatedTarget instanceof Node && owner.contains(event.relatedTarget)) return;
    if (event.type === 'pointerleave' && owner.contains(document.activeElement)) return;
    if (event.type === 'focusout' && owner.matches(':hover')) return;
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      hoverTimer = undefined;
    }
    const delay = menuCtx?.hoverCloseDelay ?? 140;
    if (event.type === 'focusout' || delay <= 0) {
      handleSetOpen(false);
      return;
    }
    hoverTimer = setTimeout(() => {
      hoverTimer = undefined;
      handleSetOpen(false);
    }, delay);
  }
</script>

<li
  class={cn('svadmin-menu__item svadmin-submenu', className)}
  data-slot="sub-menu"
  data-open={isOpen ? 'true' : undefined}
  onpointerenter={scheduleFlyoutOpen}
  onpointerleave={closeFlyout}
  onfocusin={() => { if (isPopupMode) handleSetOpen(true); }}
  onfocusout={closeFlyout}
>
  <button
    type="button"
    class="svadmin-menu__link"
    data-disabled={disabled ? 'true' : undefined}
    aria-expanded={isOpen}
    aria-label={isPopupMode && resolvedLabel ? resolvedLabel : undefined}
    title={isPopupMode && resolvedLabel ? resolvedLabel : undefined}
    {disabled}
    onclick={handleToggle}
    onkeydown={(event) => menuCtx?.handleKeydown(event, subId, true, disabled)}
  >
    {#if icon}<span class="svadmin-menu__icon">{@render icon()}</span>{/if}
    <span class="svadmin-menu__label">
      {#if typeof title === 'function'}{@render title()}{:else}{resolvedLabel}{/if}
    </span>
    <span class="svadmin-menu__chevron" aria-hidden="true">
      {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown size={14} />{/if}
    </span>
  </button>

  {#if isOpen || isPopupMode}
    <ul
      class="svadmin-menu__list"
      data-depth={parentDepth + 1}
      style={mode === 'vertical' && !isPopupMode ? `padding-inline-start:${levelIndent}px;` : undefined}
    >
      {@render children?.()}
    </ul>
  {/if}
</li>
