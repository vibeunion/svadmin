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
  import { onMount, setContext, tick, untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import Affix from './Affix.svelte';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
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
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Anchor'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Anchor'>> | undefined;
    style?: string;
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
    label: labelProp,
    getContainer,
    classNames,
    styles,
    style,
    class: className = '',
    children,
    onselect,
    onSelect,
    onChange,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const hasConfig = hasComponentConfig();
  const activeLocale = $derived(
    resolveComponentLocale({
      configLocale: hasConfig ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const label = $derived(
    labelProp ?? componentText(i18n, activeLocale, 'anchor.onThisPage', config.localeMessages),
  );

  const effectiveOffset = $derived(typeof boundary === 'number' ? boundary : (targetOffset ?? offset));
  let registeredIds = $state<string[]>([]);
  let active = $state(untrack(() => (items[0] ? resolveItemId(items[0]) : '')));
  let listEl = $state<HTMLUListElement | null>(null);
  let inkMetric = $state<{ top: number; height: number; visible: boolean }>({
    top: 4,
    height: 18,
    visible: false,
  });
  let observer: IntersectionObserver | undefined;

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Anchor',
      props: { direction, lineless, affix, active },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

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

  function syncInkPosition(): void {
    if (!listEl || direction !== 'vertical' || lineless || !active) {
      inkMetric = { top: 0, height: 0, visible: false };
      return;
    }
    const activeAnchor = listEl.querySelector<HTMLElement>(
      `a[data-anchor-target="${CSS.escape(active)}"]`,
    );
    if (!activeAnchor) {
      inkMetric = { top: 0, height: 0, visible: false };
      return;
    }
    const listRect = listEl.getBoundingClientRect();
    const linkRect = activeAnchor.getBoundingClientRect();
    const height = Math.max(14, linkRect.height > 0 ? linkRect.height - 6 : 18);
    const top = Math.max(0, linkRect.top - listRect.top + 3);
    inkMetric = { top, height, visible: true };
  }

  $effect(() => {
    void [active, direction, lineless, items.length, registeredIds.length];
    void tick().then(syncInkPosition);
  });

  onMount(() => {
    syncInkPosition();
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
    class={cn(
      'svadmin-anchor flex min-w-0 flex-col gap-2',
      lineless && 'svadmin-anchor--lineless',
      slotMap.classes.root,
      className,
    )}
    style={slotMap.styles.root}
    data-direction={direction}
    data-lineless={lineless ? 'true' : undefined}
    aria-label={label}
  >
    <p
      class={cn(
        'svadmin-anchor__title m-0 text-xs font-semibold tracking-wider text-muted-foreground uppercase',
        slotMap.classes.title,
      )}
      style={slotMap.styles.title}
    >
      {label}
    </p>
    <div class="relative min-w-0">
      {#if direction === 'vertical' && !lineless}
        <span
          class="pointer-events-none absolute inset-y-0 start-0 w-0.5 rounded-full bg-[var(--svadmin-fill-3,var(--border))]"
          aria-hidden="true"
        ></span>
        {#if active}
          <span
            class="pointer-events-none absolute start-0 z-10 w-0.5 rounded-full bg-primary transition-[transform,height] duration-200 ease-out motion-reduce:transition-none"
            data-svadmin-anchor-ink
            style={`transform: translateY(${inkMetric.top}px); height: ${inkMetric.visible ? inkMetric.height : 18}px`}
            aria-hidden="true"
          ></span>
        {/if}
      {/if}
      <ul
        bind:this={listEl}
        class={cn(
          'm-0 list-none p-0',
          direction === 'horizontal'
            ? 'flex flex-wrap items-center gap-2 border-b border-border pb-1'
            : cn('flex flex-col gap-0.5', !lineless && 'ps-2'),
        )}
      >
        {#each items as item (resolveItemId(item))}
          {@const itemId = resolveItemId(item)}
          {@const itemLabel = resolveItemLabel(item)}
          {@const isActive = active === itemId}
          <li
            style:padding-inline-start={
              direction === 'vertical' ? `${Math.max(0, (item.level ?? 1) - 1) * 0.75}rem` : undefined
            }
          >
            <a
              href={`#${itemId}`}
              data-anchor-target={itemId}
              class={cn(
                'svadmin-anchor__link block rounded-[2px] px-2 py-1 text-[13px] leading-5 no-underline transition-colors cursor-pointer focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none',
                direction === 'horizontal'
                  ? cn(
                      '-mb-[5px] w-auto rounded-none border-b-2 pb-1.5',
                      isActive
                        ? 'is-active border-primary font-medium text-primary'
                        : 'border-transparent text-muted-foreground hover:text-foreground',
                    )
                  : isActive
                    ? 'is-active bg-[var(--svadmin-fill-2)] font-medium text-primary'
                    : 'text-muted-foreground hover:bg-[var(--svadmin-fill-2)] hover:text-foreground',
                slotMap.classes.link,
              )}
              style={slotMap.styles.link}
              aria-current={isActive ? 'location' : undefined}
              onclick={(e) => {
                e.preventDefault();
                jump(itemId);
              }}
            >
              {itemLabel}
            </a>
          </li>
        {/each}
        {#if children}
          {@render children()}
        {/if}
      </ul>
    </div>
  </nav>
{/snippet}

{#if affix}
  <Affix offsetTop={effectiveOffset} target={getContainer}>
    {@render anchorNav()}
  </Affix>
{:else}
  {@render anchorNav()}
{/if}
