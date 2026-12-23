<script module lang="ts">
  import type { Snippet } from 'svelte';

  export interface CollapseItem {
    id?: string | number;
    key?: string | number;
    name?: string | number;
    title?: string;
    header?: string;
    description?: string;
    extra?: Snippet;
    content: Snippet;
    disabled?: boolean;
    [key: string]: unknown;
  }

  export interface CollapseContextValue {
    readonly expandIconPosition: 'left' | 'right';
    readonly showExpandIcon: boolean;
    readonly expandIcon: Snippet | undefined;
    readonly destroyOnHide: boolean;
    readonly lazyload: boolean;
    readonly size: 'mini' | 'small' | 'default' | 'large';
    readonly anatomy?: import('../semantic-anatomy.js').ResolvedSemanticAnatomy<import('../semantic-anatomy.js').SemanticSlotsFor<'Collapse'>> | undefined;
    isOpen: (id: string | number) => boolean;
    shouldMount: (id: string | number, itemDestroyOnHide?: boolean) => boolean;
    toggle: (id: string | number, disabled?: boolean) => void;
  }

  export const COLLAPSE_CONTEXT_KEY = Symbol('svadmin-collapse-context');
</script>

<script lang="ts">
  import { setContext } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { resolveSizeToken, useComponentConfig } from './component-config.js';
  import { collapseRecipe } from '../recipes.js';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';

  interface Props {
    items?: CollapseItem[];
    openIds?: (string | number)[];
    activeKey?: string | number | (string | number)[];
    defaultActiveKey?: string | number | (string | number)[];
    /** 是否允许多个面板同时展开；accordion 仍优先。 */
    multiple?: boolean;
    accordion?: boolean;
    /** 对齐折叠面板：默认带外框，可关闭以适应卡片内嵌套。 */
    bordered?: boolean;
    ghost?: boolean;
    collapsible?: 'header' | 'icon' | 'disabled';
    /** 展开图标位置，对齐参考实现的 expand-icon-position。 */
    expandIconPosition?: 'left' | 'right';
    /** 尺寸规范 */
    size?: 'mini' | 'small' | 'default' | 'large';
    /** 关闭后是否销毁内容；默认保留以便做高度过渡。 */
    destroyOnHide?: boolean;
    destroyInactivePanel?: boolean;
    /** 首次展开前不渲染内容，对齐参考实现的 lazyload。 */
    lazyload?: boolean;
    /** 拆分模式：每个面板为独立卡片，间隔 var(--svadmin-space-2)。 */
    split?: boolean | undefined;
    /** 是否显示展开图标。 */
    showExpandIcon?: boolean;
    /** 自定义展开图标，替代默认 ChevronDown。 */
    expandIcon?: Snippet;
    /** 启用 W3C Open UI 原生 `<details name="...">` 互斥手风琴与 `interpolate-size: allow-keywords` 平滑尺寸插值。 */
    nativeDetails?: boolean;
    /** 自定义原生互斥折叠分组名（默认在 `accordion` 模式下自动派生）。 */
    exclusiveGroupName?: string;
    class?: string;
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Collapse'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Collapse'>> | undefined;
    children?: Snippet;
    onchange?: (openIds: (string | number)[]) => void;
    onChange?: (openIds: (string | number)[]) => void;
  }

  const toArray = (v: unknown): (string | number)[] =>
    Array.isArray(v) ? v : (v !== undefined && v !== null ? [v as string | number] : []);

  let {
    items = [],
    openIds = $bindable([]),
    activeKey,
    defaultActiveKey,
    multiple = true,
    accordion = false,
    bordered = true,
    ghost = false,
    split = false,
    collapsible = 'header',
    expandIconPosition = 'right',
    size: sizeProp,
    destroyOnHide = false,
    destroyInactivePanel,
    lazyload = false,
    showExpandIcon = true,
    expandIcon,
    nativeDetails = false,
    exclusiveGroupName,
    class: className = '',
    style: styleProp,
    classNames,
    styles: slotStyles,
    children,
    onchange,
    onChange,
  }: Props = $props();

  const collapseUid = $props.id();
  const config = useComponentConfig();
  const size = $derived(resolveSizeToken(sizeProp, config));
  const effectiveDestroyOnHide = $derived(destroyInactivePanel ?? destroyOnHide);
  const baseSlots = $derived(collapseRecipe({ bordered, ghost, split }));
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Collapse',
      props: { bordered, ghost, split, accordion, collapsible, expandIconPosition, size },
      baseClasses: baseSlots,
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  const clampAccordion = (ids: (string | number)[]): (string | number)[] =>
    (accordion || !multiple) && ids.length > 1 ? ids.slice(0, 1) : ids;

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (activeKey !== undefined) {
        openIds = clampAccordion(toArray(activeKey));
      } else if (defaultActiveKey !== undefined && openIds.length === 0) {
        openIds = clampAccordion(toArray(defaultActiveKey));
      } else if ((accordion || !multiple) && openIds.length > 1) {
        openIds = clampAccordion(openIds);
      }
    } else if (activeKey !== undefined) {
      openIds = clampAccordion(toArray(activeKey));
    }
  });

  const normalizedItems = $derived(
    items.map((item, index) => {
      const id = String(item.id ?? item.key ?? item.name ?? index);
      const title = item.title ?? item.header ?? '';
      return {
        ...item,
        id,
        title,
      };
    }),
  );

  let openedIds = $state<string[]>([]);
  $effect(() => {
    const unseen = openIds.map(String).filter((id) => !openedIds.includes(id));
    if (unseen.length) openedIds = [...openedIds, ...unseen];
  });

  function isOpenById(id: string | number): boolean {
    const strId = String(id);
    return openIds.some((v) => String(v) === strId);
  }

  function shouldMountById(id: string | number, itemDestroyOnHide?: boolean): boolean {
    const open = isOpenById(id);
    if (open) return true;
    if (itemDestroyOnHide ?? effectiveDestroyOnHide) return false;
    if (lazyload && !openedIds.includes(String(id))) return false;
    return true;
  }

  function toggle(id: string | number, disabled = false): void {
    if (disabled || collapsible === 'disabled') return;
    const strId = String(id);
    const isOpen = isOpenById(strId);
    let next: (string | number)[];
    if (isOpen) next = openIds.filter((value) => String(value) !== strId);
    else if (!multiple || accordion) next = [id];
    else next = [...openIds, id];
    openIds = next;
    onchange?.(next);
    onChange?.(next);
  }

  function handleHeaderKeydown(event: KeyboardEvent): void {
    const current = event.currentTarget as HTMLElement | null;
    const root = current?.closest('.svadmin-collapse');
    if (!current || !root) return;
    const triggers = [...root.querySelectorAll<HTMLButtonElement>('.svadmin-collapse__trigger:not(:disabled)')];
    const idx = triggers.indexOf(current as HTMLButtonElement);
    if (idx < 0 || triggers.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      triggers[(idx + 1) % triggers.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      triggers[(idx - 1 + triggers.length) % triggers.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      triggers[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      triggers[triggers.length - 1]?.focus();
    }
  }

  setContext<CollapseContextValue>(COLLAPSE_CONTEXT_KEY, {
    get expandIconPosition() { return expandIconPosition; },
    get showExpandIcon() { return showExpandIcon; },
    get expandIcon() { return expandIcon; },
    get destroyOnHide() { return effectiveDestroyOnHide; },
    get lazyload() { return lazyload; },
    get size() { return size; },
    get anatomy() { return anatomy; },
    isOpen: isOpenById,
    shouldMount: shouldMountById,
    toggle,
  });
</script>

{#snippet collapseBody()}
  {@const slots = anatomy.classes}
  <div
    class={cn(slots.root, className)}
    style={joinInlineStyles(styleProp, anatomy.styles.root)}
    data-bordered={bordered}
    data-ghost={ghost ? 'true' : undefined}
    data-split={split ? 'true' : undefined}
    data-collapsible={collapsible}
    data-expand-icon-position={expandIconPosition}
    data-size={size}
    data-native-details={nativeDetails ? 'true' : undefined}
  >
    {#each normalizedItems as item (item.id)}
      {@const open = isOpenById(item.id)}
      {@const panelId = `svadmin-collapse-${collapseUid}-${item.id}`}
      {#if nativeDetails}
        <details
          class={cn(slots.item, 'svadmin-collapse__native-details')}
          style={anatomy.styles.item}
          name={accordion || !multiple ? (exclusiveGroupName ?? `svadmin-accordion-${collapseUid}`) : undefined}
          open={open}
          data-state={open ? 'open' : 'closed'}
          ontoggle={(ev) => {
            const nextOpen = (ev.currentTarget as HTMLDetailsElement).open;
            if (nextOpen !== isOpenById(item.id)) toggle(item.id, item.disabled);
          }}
        >
          <summary
            class={cn(slots.trigger, open && 'is-open')}
            style={anatomy.styles.trigger}
            aria-disabled={item.disabled || collapsible === 'disabled' ? 'true' : undefined}
            onclick={(ev) => {
              if (item.disabled || collapsible === 'disabled') ev.preventDefault();
            }}
          >
            {#if showExpandIcon && expandIconPosition === 'left'}
              <span class={slots.icon} style={anatomy.styles.icon} aria-hidden="true">
                {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
              </span>
            {/if}
            <span class="svadmin-collapse__label">
              <strong>{item.title}</strong>
              {#if item.description}<small>{item.description}</small>{/if}
            </span>
            {#if item.extra}
              <span class="svadmin-collapse__extra">{@render item.extra()}</span>
            {/if}
            {#if showExpandIcon && expandIconPosition === 'right'}
              <span class={slots.icon} style={anatomy.styles.icon} aria-hidden="true">
                {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
              </span>
            {/if}
          </summary>
          <div id={panelId} class={slots.body} style={anatomy.styles.body}>
            {@render item.content()}
          </div>
        </details>
      {:else}
      <section class={slots.item} style={anatomy.styles.item} data-state={open ? 'open' : 'closed'}>
        <div class={slots.header} style={anatomy.styles.header} data-state={open ? 'open' : 'closed'}>
          <button
            type="button"
            class={cn(slots.trigger, open && 'is-open')}
            style={anatomy.styles.trigger}
            aria-expanded={open}
            aria-controls={panelId}
            disabled={item.disabled || collapsible === 'disabled'}
            onkeydown={(e) => {
              handleHeaderKeydown(e);
              if (!e.defaultPrevented && collapsible === 'icon' && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                toggle(item.id, item.disabled);
              }
            }}
            onclick={() => { if (collapsible !== 'icon') toggle(item.id, item.disabled); }}
          >
            {#if showExpandIcon && expandIconPosition === 'left'}
              <span
                class={slots.icon}
                style={anatomy.styles.icon}
                aria-hidden="true"
                onclick={collapsible === 'icon' ? (e) => { e.stopPropagation(); toggle(item.id, item.disabled); } : undefined}
              >
                {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
              </span>
            {/if}
            <span class="svadmin-collapse__label">
              <strong>{item.title}</strong>
              {#if item.description}<small>{item.description}</small>{/if}
            </span>
            {#if showExpandIcon && expandIconPosition === 'right'}
              <span
                class={slots.icon}
                style={anatomy.styles.icon}
                aria-hidden="true"
                onclick={collapsible === 'icon' ? (e) => { e.stopPropagation(); toggle(item.id, item.disabled); } : undefined}
              >
                {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
              </span>
            {/if}
          </button>
          {#if item.extra}
            <div class="svadmin-collapse__extra">
              {@render item.extra()}
            </div>
          {/if}
        </div>
        {#if shouldMountById(item.id)}
          <div
            id={panelId}
            class={slots.content}
            style={anatomy.styles.content}
            data-state={open ? 'open' : 'closed'}
            inert={!open}
            aria-hidden={!open}
          >
            <div class={slots.body} style={anatomy.styles.body}>
              {@render item.content()}
            </div>
          </div>
        {/if}
      </section>
      {/if}
    {/each}
    {#if children}
      {@render children()}
    {/if}
  </div>
{/snippet}
{@render collapseBody()}

<style>
  .svadmin-collapse {
    overflow: hidden;
    border: 1px solid var(--svadmin-collapse-border-color, var(--border));
    border-radius: var(--radius-md);
    background: var(--svadmin-collapse-bg, var(--card));
  }
  .svadmin-collapse--borderless { border: 0; border-radius: 0; background: transparent; }
  .svadmin-collapse--borderless :global(.svadmin-collapse-item__header),
  .svadmin-collapse--borderless :global(.svadmin-collapse__trigger),
  .svadmin-collapse--borderless :global(.svadmin-collapse__trigger[aria-expanded='true']) { background: transparent; }
  .svadmin-collapse--ghost :global(.svadmin-collapse-item__header),
  .svadmin-collapse--ghost :global(.svadmin-collapse__trigger),
  .svadmin-collapse--ghost :global(.svadmin-collapse__trigger[aria-expanded='true']) { background: transparent; }
  .svadmin-collapse--borderless > :global(.svadmin-collapse__item + .svadmin-collapse__item) { border-block-start: 1px solid var(--svadmin-collapse-border-color, var(--border)); }
  .svadmin-collapse :global(.svadmin-collapse__item + .svadmin-collapse__item) { border-block-start: 1px solid var(--svadmin-collapse-border-color, var(--border)); }
  .svadmin-collapse[data-split='true'],
  .svadmin-collapse--split {
    display: flex;
    flex-direction: column;
    gap: var(--svadmin-space-2, 8px);
    overflow: visible;
    border: 0;
    border-radius: 0;
    background: transparent;
  }
  .svadmin-collapse[data-split='true'] > :global(.svadmin-collapse__item),
  .svadmin-collapse--split > :global(.svadmin-collapse__item) {
    overflow: hidden;
    border: 1px solid var(--svadmin-collapse-border-color, var(--border));
    border-radius: var(--radius-md);
    background: var(--svadmin-collapse-bg, var(--card));
  }
  .svadmin-collapse[data-split='true'] > :global(.svadmin-collapse__item + .svadmin-collapse__item),
  .svadmin-collapse--split > :global(.svadmin-collapse__item + .svadmin-collapse__item) {
    border-block-start: 1px solid var(--svadmin-collapse-border-color, var(--border));
  }
  .svadmin-collapse :global(.svadmin-collapse-item__header) {
    display: flex;
    align-items: center;
    width: 100%;
    background: var(--svadmin-collapse-header-bg, var(--svadmin-fill-1, var(--muted)));
  }
  .svadmin-collapse :global(.svadmin-collapse__trigger) {
    display: flex;
    align-items: center;
    gap: var(--svadmin-space-2);
    flex: 1;
    min-width: 0;
    padding: 8px 13px;
    font-size: var(--svadmin-text-body);
    line-height: var(--svadmin-control-h-mini);
    border: 0;
    background: var(--svadmin-collapse-header-bg, var(--svadmin-fill-1, var(--muted)));
    color: var(--foreground);
    text-align: start;
    cursor: pointer;
  }
  .svadmin-collapse :global(.svadmin-collapse__trigger:hover) { background: var(--svadmin-collapse-header-hover-bg, var(--svadmin-fill-2, var(--muted))); }
  .svadmin-collapse :global(.svadmin-collapse__trigger:focus-visible) {
    background: var(--svadmin-fill-2, var(--muted));
    outline: var(--svadmin-focus-width, 2px) solid var(--ring);
    outline-offset: -2px;
  }
  .svadmin-collapse :global(.svadmin-collapse__trigger[aria-expanded='true']) { background: var(--svadmin-collapse-header-bg, var(--svadmin-fill-1, var(--muted))); }
  .svadmin-collapse :global(.svadmin-collapse__label) { display: grid; flex: 1; gap: 0.1rem; min-width: 0; }
  .svadmin-collapse :global(.svadmin-collapse__label strong) { font-size: var(--svadmin-text-body); font-weight: 400; }
  .svadmin-collapse :global(.svadmin-collapse__trigger[aria-expanded='true'] .svadmin-collapse__label strong) { font-weight: 500; }
  .svadmin-collapse :global(.svadmin-collapse__label small) { color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  .svadmin-collapse :global(.svadmin-collapse__extra) {
    display: inline-flex;
    align-items: center;
    margin-inline-end: var(--svadmin-space-2, 0.5rem);
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-caption, 0.75rem);
  }
  .svadmin-collapse :global(.svadmin-collapse__icon) { display: inline-flex; flex: 0 0 auto; color: var(--muted-foreground); transition: transform var(--svadmin-motion-fast) var(--svadmin-motion-easing); }
  .svadmin-collapse :global(.svadmin-collapse__trigger.is-open .svadmin-collapse__icon) { transform: rotate(180deg); }
  .svadmin-collapse :global(.svadmin-collapse__trigger:disabled) { cursor: not-allowed; opacity: 1; color: var(--svadmin-text-4); }
  .svadmin-collapse :global(.svadmin-collapse__content) {
    display: grid;
    grid-template-rows: 0fr;
    border-block-start: 1px solid transparent;
    background: var(--card);
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-body);
    line-height: var(--svadmin-leading-body);
    transition:
      grid-template-rows var(--svadmin-motion-standard) var(--svadmin-motion-easing),
      border-color var(--svadmin-motion-standard) var(--svadmin-motion-easing);
  }
  .svadmin-collapse :global(.svadmin-collapse__content[data-state='open']) { grid-template-rows: 1fr; border-block-start-color: var(--border); }
  .svadmin-collapse :global(.svadmin-collapse__content-inner) { min-height: 0; overflow: hidden; padding-inline: var(--svadmin-space-4); }
  .svadmin-collapse :global(.svadmin-collapse__content[data-state='open'] .svadmin-collapse__content-inner) {
    padding-block: var(--svadmin-space-3) var(--svadmin-space-4);
  }

  /* Size variations */
  .svadmin-collapse[data-size='mini'] :global(.svadmin-collapse__trigger) {
    padding: 4px 8px;
    font-size: var(--svadmin-text-caption, 0.75rem);
  }
  .svadmin-collapse[data-size='mini'] :global(.svadmin-collapse__content-inner) {
    padding-inline: var(--svadmin-space-2, 0.5rem);
  }
  .svadmin-collapse[data-size='small'] :global(.svadmin-collapse__trigger) {
    padding: 6px 10px;
    font-size: var(--svadmin-text-caption, 0.75rem);
  }
  .svadmin-collapse[data-size='small'] :global(.svadmin-collapse__content-inner) {
    padding-inline: var(--svadmin-space-3, 0.75rem);
  }
  .svadmin-collapse[data-size='large'] :global(.svadmin-collapse__trigger) {
    padding: 12px 16px;
    font-size: var(--svadmin-text-section, 1rem);
  }
  .svadmin-collapse[data-size='large'] :global(.svadmin-collapse__content-inner) {
    padding-inline: var(--svadmin-space-5, 1.25rem);
  }

  .svadmin-collapse__native-details {
    interpolate-size: allow-keywords;
  }
  .svadmin-collapse__native-details > summary {
    list-style: none;
  }
  .svadmin-collapse__native-details > summary::-webkit-details-marker {
    display: none;
  }
  .svadmin-collapse__native-details::details-content {
    overflow: clip;
    block-size: 0;
    transition:
      block-size var(--svadmin-motion-standard, 180ms) var(--svadmin-motion-easing, ease),
      content-visibility var(--svadmin-motion-standard, 180ms) allow-discrete;
  }
  .svadmin-collapse__native-details[open]::details-content {
    block-size: auto;
  }

  @media (prefers-reduced-motion: reduce) {
    .svadmin-collapse :global(.svadmin-collapse__icon),
    .svadmin-collapse :global(.svadmin-collapse__content),
    .svadmin-collapse__native-details::details-content { transition: none; }
  }
</style>
