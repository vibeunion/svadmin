<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { cn } from '../utils.js';

  export interface MenuEntry {
    id: string;
    label: string;
    type?: 'item' | 'group' | 'divider' | 'itemGroup';
    href?: string;
    disabled?: boolean;
    badge?: string | number;
    children?: MenuEntry[];
  }

  interface Props {
    items: MenuEntry[];
    mode?: 'vertical' | 'horizontal' | 'pop' | 'popButton';
    theme?: 'light' | 'dark';
    accordion?: boolean;
    selected?: string;
    openKeys?: string[];
    collapsed?: boolean;
    levelIndent?: number;
    maxVisibleItems?: number;
    label?: string;
    class?: string;
    icon?: Snippet<[MenuEntry]>;
    onselect?: (item: MenuEntry) => void;
    onopenchange?: (keys: string[]) => void;
  }

  let nav = $state<HTMLElement | null>(null);

  let {
    items,
    mode = 'vertical',
    theme = 'light',
    accordion = false,
    selected = $bindable(),
    openKeys = $bindable([]),
    collapsed = false,
    levelIndent = 16,
    maxVisibleItems,
    label = 'Menu',
    class: className = '',
    icon,
    onselect,
    onopenchange,
  }: Props = $props();

  const isPopupMode = $derived(collapsed || mode === 'pop' || mode === 'popButton');
  const effectiveItems = $derived.by((): MenuEntry[] => {
    if (mode !== 'horizontal' || maxVisibleItems === undefined || items.length <= maxVisibleItems) return items;
    const head = items.slice(0, Math.max(1, maxVisibleItems));
    const tail = items.slice(Math.max(1, maxVisibleItems));
    return [...head, { id: '__svadmin_menu_overflow__', label: '···', children: tail }];
  });

  function isOpen(item: MenuEntry): boolean {
    return openKeys.includes(item.id);
  }

  function setOpen(item: MenuEntry, open: boolean): void {
    if (item.disabled) return;
    if (!item.children?.length || isOpen(item) === open) return;
    const next = open ? (accordion ? [item.id] : [...openKeys, item.id]) : openKeys.filter((key) => key !== item.id);
    openKeys = next;
    onopenchange?.(next);
  }

  function toggle(item: MenuEntry): void {
    setOpen(item, !isOpen(item));
  }

  function closeFlyout(event: PointerEvent | FocusEvent, item: MenuEntry): void {
    if (!isPopupMode || !(event.currentTarget instanceof HTMLElement)) return;
    const owner = event.currentTarget;
    if (event.relatedTarget instanceof Node && owner.contains(event.relatedTarget)) return;
    if (event.type === 'pointerleave' && owner.contains(document.activeElement)) return;
    if (event.type === 'focusout' && owner.matches(':hover')) return;
    setOpen(item, false);
  }

  function select(item: MenuEntry): void {
    if (item.disabled) return;
    selected = item.id;
    onselect?.(item);
    if (item.children?.length) toggle(item);
  }

  function links(): HTMLElement[] {
    if (!nav) return [];
    return [...nav.querySelectorAll<HTMLElement>('.svadmin-menu__link:not([disabled]):not([data-disabled="true"]):not([aria-disabled="true"])')]
      .filter(link => {
        for (let node: HTMLElement | null = link; node && node !== nav; node = node.parentElement) {
          if (getComputedStyle(node).display === 'none') return false;
        }
        return true;
      });
  }

  function onkeydown(event: KeyboardEvent, item: MenuEntry): void {
    const items = links();
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const next = currentIndex < 0 ? 0 : (currentIndex + delta + items.length) % items.length;
      items[next]?.focus();
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      (event.key === 'Home' ? items[0] : items[items.length - 1])?.focus();
      return;
    }
    if (event.key === 'ArrowRight' && document.activeElement instanceof HTMLElement) {
      const expanded = document.activeElement.getAttribute('aria-expanded');
      if (expanded === 'false') {
        event.preventDefault();
        setOpen(item, true);
      } else if (expanded === 'true') {
        const nested = document.activeElement.closest('li')?.querySelector<HTMLElement>(':scope > .svadmin-menu__list');
        const child = nested?.querySelector<HTMLElement>('.svadmin-menu__link:not([disabled]):not([data-disabled="true"])');
        if (child) {
          event.preventDefault();
          child.focus();
        }
      }
      return;
    }
    if (event.key === 'ArrowLeft' && document.activeElement instanceof HTMLElement) {
      const nested = document.activeElement.closest('.svadmin-menu__list[data-depth]:not([data-depth="0"])');
      const parent = nested?.parentElement?.querySelector<HTMLElement>(':scope > .svadmin-menu__link');
      if (parent) {
        event.preventDefault();
        parent.focus();
      }
    }
  }
</script>

{#snippet renderItems(nodes: MenuEntry[], depth: number)}
  <ul
    class="svadmin-menu__list"
    data-depth={depth}
    style={depth > 0 && mode === 'vertical' && !isPopupMode ? `padding-inline-start:${levelIndent}px;` : undefined}
  >
    {#each nodes as item (item.id)}
      {#if item.type === 'divider'}
        <li class="my-1 border-t border-border/70" role="separator"></li>
      {:else if item.type === 'group' || item.type === 'itemGroup'}
        <li class="svadmin-menu__group py-1" role="group" aria-label={item.label}>
          {#if !collapsed}
            <div class="px-3 py-1 text-[11px] font-medium text-muted-foreground">{item.label}</div>
          {/if}
          {#if item.children?.length}
            {@render renderItems(item.children, depth)}
          {/if}
        </li>
      {:else}
        <li
          class="svadmin-menu__item"
          data-open={isOpen(item) ? 'true' : undefined}
          onpointerenter={() => { if (isPopupMode) setOpen(item, true); }}
          onpointerleave={(event) => closeFlyout(event, item)}
          onfocusin={() => { if (isPopupMode) setOpen(item, true); }}
          onfocusout={(event) => closeFlyout(event, item)}
        >
          {#if item.href && !item.children?.length}
            <a
              class="svadmin-menu__link"
              data-selected={selected === item.id ? 'true' : undefined}
              data-disabled={item.disabled ? 'true' : undefined}
              aria-current={selected === item.id ? 'page' : undefined}
              aria-label={isPopupMode ? item.label : undefined}
              title={isPopupMode ? item.label : undefined}
              href={item.href}
              onclick={() => select(item)}
              onkeydown={(event) => onkeydown(event, item)}
            >
              {#if icon}<span class="svadmin-menu__icon">{@render icon(item)}</span>{/if}
              <span class="svadmin-menu__label">{item.label}</span>
              {#if item.badge !== undefined}<span class="svadmin-menu__badge">{item.badge}</span>{/if}
            </a>
          {:else}
            <button
              type="button"
              class="svadmin-menu__link"
              data-selected={selected === item.id ? 'true' : undefined}
              data-disabled={item.disabled ? 'true' : undefined}
              aria-expanded={item.children?.length ? isOpen(item) : undefined}
              aria-label={isPopupMode ? item.label : undefined}
              title={isPopupMode ? item.label : undefined}
              disabled={item.disabled}
              onclick={() => select(item)}
              onkeydown={(event) => onkeydown(event, item)}
            >
              {#if icon}<span class="svadmin-menu__icon">{@render icon(item)}</span>{/if}
              <span class="svadmin-menu__label">{item.label}</span>
              {#if item.badge !== undefined}<span class="svadmin-menu__badge">{item.badge}</span>{/if}
              {#if item.children?.length}<span class="svadmin-menu__chevron"><ChevronDown size={14} aria-hidden="true" /></span>{/if}
            </button>
          {/if}
          {#if item.children?.length && isOpen(item)}
            {@render renderItems(item.children, depth + 1)}
          {/if}
        </li>
      {/if}
    {/each}
  </ul>
{/snippet}

<nav
  bind:this={nav}
  class={cn('svadmin-menu', theme === 'dark' && 'svadmin-menu--dark', className)}
  data-mode={mode}
  data-theme={theme}
  data-collapsed={collapsed ? 'true' : 'false'}
  data-pop-button={mode === 'popButton' ? 'true' : undefined}
  data-accordion={accordion ? 'true' : undefined}
  aria-label={label}
>
  {@render renderItems(effectiveItems, 0)}
</nav>

<style>
  .svadmin-menu { min-width: 0; color: var(--foreground); }
  .svadmin-menu__list { display: grid; gap: var(--svadmin-space-1); margin: 0; padding: 0; list-style: none; }
  .svadmin-menu__item { min-width: 0; }
  .svadmin-menu__link {
    display: flex;
    align-items: center;
    gap: var(--svadmin-space-2);
    width: 100%;
    min-height: 2.5rem;
    padding-inline: var(--svadmin-space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-body);
    text-align: start;
    text-decoration: none;
    cursor: pointer;
  }
  .svadmin-menu__link:hover { background: var(--svadmin-fill-2, var(--muted)); color: var(--foreground); }
  .svadmin-menu__link[data-selected='true'] { background: var(--svadmin-fill-2, var(--muted)); color: var(--primary); font-weight: 500; }
  .svadmin-menu__link[data-disabled='true'] { opacity: 1; color: var(--svadmin-text-4); cursor: not-allowed; }
  .svadmin-menu__link:focus-visible { outline: var(--svadmin-focus-width) solid color-mix(in oklch, var(--ring) 48%, transparent); outline-offset: var(--svadmin-focus-offset); }
  .svadmin-menu__icon { display: inline-flex; flex: 0 0 auto; }
  .svadmin-menu__label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .svadmin-menu__badge { margin-inline-start: auto; padding-inline: var(--svadmin-space-2); border-radius: 999px; background: var(--muted); color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  .svadmin-menu__chevron { margin-inline-start: auto; transition: transform 120ms ease; }
  .svadmin-menu__item[data-open='true'] > .svadmin-menu__link .svadmin-menu__chevron { transform: rotate(180deg); }
  .svadmin-menu__list[data-depth]:not([data-depth='0']) { margin-block-start: var(--svadmin-space-1); margin-inline-start: 1.25rem; }
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__label,
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__badge,
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__chevron { display: none; }
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__link { justify-content: center; padding-inline: 0; }
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__item { position: relative; }
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__list[data-depth]:not([data-depth='0']) {
    display: none;
    position: absolute;
    z-index: 30;
    inset-block-start: 0;
    inset-inline-start: 100%;
    min-width: 12rem;
    margin: 0;
    padding: var(--svadmin-space-1);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--card);
    box-shadow: var(--shadow-lg, 0 12px 30px color-mix(in srgb, var(--foreground) 16%, transparent));
  }
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__item:hover > .svadmin-menu__list,
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__item:focus-within > .svadmin-menu__list { display: grid; }
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__list[data-depth]:not([data-depth='0']) .svadmin-menu__label,
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__list[data-depth]:not([data-depth='0']) .svadmin-menu__badge { display: inline; }
  .svadmin-menu[data-collapsed='true'] .svadmin-menu__list[data-depth]:not([data-depth='0']) .svadmin-menu__link { justify-content: flex-start; padding-inline: var(--svadmin-space-3); }
  .svadmin-menu[data-mode='horizontal'] > .svadmin-menu__list { grid-auto-flow: column; grid-auto-columns: max-content; }
  .svadmin-menu[data-mode='horizontal'] .svadmin-menu__item { position: relative; }
  .svadmin-menu[data-mode='horizontal'] .svadmin-menu__list[data-depth]:not([data-depth='0']) {
    position: absolute;
    z-index: 30;
    inset-block-start: calc(100% + var(--svadmin-space-1));
    inset-inline-start: 0;
    min-width: 12rem;
    margin: 0;
    padding: var(--svadmin-space-1);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--card);
    box-shadow: var(--shadow-lg, 0 12px 30px color-mix(in srgb, var(--foreground) 16%, transparent));
  }

  /* Dark theme */
  .svadmin-menu[data-theme='dark'] {
    background: var(--sidebar, var(--card));
    color: var(--sidebar-foreground, var(--foreground));
  }
  .svadmin-menu[data-theme='dark'] .svadmin-menu__link {
    color: color-mix(in srgb, var(--sidebar-foreground, var(--foreground)) 75%, transparent);
  }
  .svadmin-menu[data-theme='dark'] .svadmin-menu__link:hover {
    background: var(--sidebar-accent, var(--muted));
    color: var(--sidebar-foreground, var(--foreground));
  }
  .svadmin-menu[data-theme='dark'] .svadmin-menu__link[data-selected='true'] {
    background: var(--sidebar-accent, var(--primary));
    color: var(--primary);
  }
  .svadmin-menu[data-theme='dark'][data-collapsed='true'] .svadmin-menu__list[data-depth]:not([data-depth='0']) {
    background: var(--sidebar, var(--card));
    border-color: var(--border);
  }

  @media (prefers-reduced-motion: reduce) { .svadmin-menu__chevron { transition: none; } }
</style>
