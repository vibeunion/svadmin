<script module lang="ts">
  export interface AnchorItem {
    id?: string;
    href?: string;
    title?: string;
    label?: string;
    level?: number;
  }

  export interface AnchorContextValue {
    readonly active: string;
    readonly direction: 'vertical' | 'horizontal';
    readonly lineless: boolean;
    jump: (id: string) => void;
    registerLink: (id: string) => void;
    unregisterLink: (id: string) => void;
  }

  export const ANCHOR_CONTEXT_KEY = Symbol('svadmin-anchor-context');
  export const ANCHOR_LEVEL_KEY = Symbol('svadmin-anchor-level');
</script>

<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import Affix from './Affix.svelte';
  import { cn } from '../utils.js';

  function resolveItemId(item: AnchorItem): string {
    return item.id ?? (item.href?.startsWith('#') ? item.href.slice(1) : item.href) ?? '';
  }

  function resolveItemLabel(item: AnchorItem): string {
    return item.title ?? item.label ?? '';
  }

  interface Props {
    items?: AnchorItem[];
    direction?: 'vertical' | 'horizontal';
    offset?: number;
    targetOffset?: number;
    boundary?: number | 'start' | 'end' | 'center' | 'nearest';
    lineless?: boolean;
    affix?: boolean;
    changeHash?: boolean;
    label?: string;
    getContainer?: (() => HTMLElement | Window | null) | undefined;
    class?: string;
    children?: Snippet;
    onselect?: (id: string) => void;
    onSelect?: (id: string) => void;
    onChange?: (id: string) => void;
  }

  let {
    items = [],
    direction = 'vertical',
    offset = 96,
    targetOffset,
    boundary = 'start',
    lineless = false,
    affix = false,
    changeHash = false,
    label = 'On this page',
    getContainer,
    class: className = '',
    children,
    onselect,
    onSelect,
    onChange,
  }: Props = $props();

  const effectiveOffset = $derived(typeof boundary === 'number' ? boundary : (targetOffset ?? offset));
  let registeredIds = $state<string[]>([]);
  let active = $state(untrack(() => (items[0] ? resolveItemId(items[0]) : '')));
  let observer: IntersectionObserver | undefined;

  const allTargetIds = $derived.by(() => {
    const ids = new Set<string>();
    for (const item of items) {
      const id = resolveItemId(item);
      if (id) ids.add(id);
    }
    for (const id of registeredIds) {
      if (id) ids.add(id);
    }
    return Array.from(ids);
  });

  function setActive(nextId: string): void {
    if (!nextId) return;
    active = nextId;
    if (changeHash && typeof window !== 'undefined' && typeof history !== 'undefined') {
      const targetHash = `#${nextId}`;
      if (window.location.hash !== targetHash) {
        history.replaceState?.(null, '', targetHash);
      }
    }
  }

  function registerLink(id: string): void {
    if (!id) return;
    if (!registeredIds.includes(id)) {
      registeredIds = [...registeredIds, id];
    }
    if (!active) {
      active = id;
    }
  }

  function unregisterLink(id: string): void {
    if (!id) return;
    registeredIds = registeredIds.filter((existing) => existing !== id);
  }

  $effect(() => {
    const ids = allTargetIds;
    const offsetPx = effectiveOffset;
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((value): value is HTMLElement => Boolean(value));
    if (elements.length === 0) return;

    const container = getContainer?.();
    const rootElement = typeof HTMLElement !== 'undefined' && container instanceof HTMLElement ? container : null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]?.target.id) setActive(visible[0].target.id);
        },
        { root: rootElement, rootMargin: `-${offsetPx}px 0px -65% 0px`, threshold: [0, 1] },
      );
      for (const element of elements) observer.observe(element);
    }

    const scrollTarget: HTMLElement | Window = rootElement ?? window;
    const handleScroll = () => {
      const baseTop = rootElement ? rootElement.getBoundingClientRect().top : 0;
      let currentId = untrack(() => active);
      for (const el of elements) {
        if (el.getBoundingClientRect().top - baseTop <= offsetPx + 12) {
          currentId = el.id;
        }
      }
      if (currentId) setActive(currentId);
    };
    scrollTarget.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      observer?.disconnect();
      observer = undefined;
      scrollTarget.removeEventListener('scroll', handleScroll);
    };
  });

  function jump(id: string): void {
    const target = document.getElementById(id);
    if (target) {
      const container = getContainer?.();
      if (typeof HTMLElement !== 'undefined' && container instanceof HTMLElement) {
        const delta = target.getBoundingClientRect().top - container.getBoundingClientRect().top;
        container.scrollTo({ top: container.scrollTop + delta - effectiveOffset, behavior: 'smooth' });
      } else if (typeof boundary === 'string' && boundary !== 'start') {
        target.scrollIntoView?.({ behavior: 'smooth', block: boundary });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY - effectiveOffset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }
    setActive(id);
    onselect?.(id);
    onSelect?.(id);
    onChange?.(id);
  }

  setContext<AnchorContextValue>(ANCHOR_CONTEXT_KEY, {
    get active() { return active; },
    get direction() { return direction; },
    get lineless() { return lineless; },
    jump,
    registerLink,
    unregisterLink,
  });
  setContext(ANCHOR_LEVEL_KEY, 0);
</script>

{#snippet anchorNav()}
  <nav
    class={cn('svadmin-anchor', lineless && 'svadmin-anchor--lineless', className)}
    data-direction={direction}
    data-lineless={lineless ? 'true' : undefined}
    aria-label={label}
  >
    <p class="svadmin-anchor__title">{label}</p>
    <ul>
      {#each items as item (resolveItemId(item))}
        {@const itemId = resolveItemId(item)}
        {@const itemLabel = resolveItemLabel(item)}
        <li style:padding-inline-start={`${Math.max(0, (item.level ?? 1) - 1) * 0.75}rem`}>
          <button
            type="button"
            class:is-active={active === itemId}
            aria-current={active === itemId ? 'location' : undefined}
            onclick={() => jump(itemId)}
          >
            {itemLabel}
          </button>
        </li>
      {/each}
      {#if children}
        {@render children()}
      {/if}
    </ul>
  </nav>
{/snippet}

{#if affix}
  <Affix offsetTop={effectiveOffset} target={getContainer}>
    {@render anchorNav()}
  </Affix>
{:else}
  {@render anchorNav()}
{/if}

<style>
  .svadmin-anchor { display: grid; gap: var(--svadmin-space-2); min-width: 0; }
  .svadmin-anchor__title { margin: 0; color: var(--muted-foreground); font-size: var(--svadmin-text-caption); font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
  .svadmin-anchor :global(ul) { display: grid; gap: var(--svadmin-space-1); margin: 0; padding: 0; list-style: none; }
  .svadmin-anchor :global(button) { width: 100%; padding: var(--svadmin-space-1) var(--svadmin-space-2); border: 0; border-inline-start: 2px solid transparent; background: transparent; color: var(--muted-foreground); font-size: var(--svadmin-text-label); text-align: start; cursor: pointer; }
  .svadmin-anchor :global(button:hover),
  .svadmin-anchor :global(button:focus-visible) { color: var(--foreground); background: var(--accent); outline: none; }
  .svadmin-anchor :global(button.is-active) { border-inline-start-color: var(--primary); color: var(--primary); font-weight: 600; }
  .svadmin-anchor--lineless :global(button),
  .svadmin-anchor--lineless :global(button.is-active) { border-inline-start-color: transparent; }
  .svadmin-anchor[data-direction='horizontal'] > ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--svadmin-space-2);
    border-block-end: 1px solid var(--border);
    padding-block-end: var(--svadmin-space-1);
  }
  .svadmin-anchor[data-direction='horizontal'] :global(button) {
    width: auto;
    border-inline-start: 0;
    border-block-end: 2px solid transparent;
  }
  .svadmin-anchor[data-direction='horizontal'] :global(button.is-active) {
    border-inline-start-color: transparent;
    border-block-end-color: var(--primary);
  }
</style>
