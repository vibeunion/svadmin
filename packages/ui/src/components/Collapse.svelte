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
    readonly bordered: boolean;
    readonly ghost: boolean;
    readonly split: boolean;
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
  const isTransparentHeader = $derived(!bordered || ghost);

  function getRootClass(rootSlot: string): string {
    if (split) {
      return cn(
        rootSlot,
        'flex flex-col gap-[var(--svadmin-space-2,8px)] overflow-visible rounded-none border-0 bg-transparent',
      );
    }
    return cn(
      rootSlot,
      'overflow-hidden [&>.svadmin-collapse__item+.svadmin-collapse__item]:border-t [&>.svadmin-collapse__item+.svadmin-collapse__item]:border-[var(--svadmin-collapse-border-color,var(--border))]',
      isTransparentHeader
        ? 'rounded-none border-0 bg-transparent'
        : 'rounded-[var(--radius-md)] border border-[var(--svadmin-collapse-border-color,var(--border))] bg-[var(--svadmin-collapse-bg,var(--card))]',
    );
  }

  function getItemClass(itemSlot: string, isNative = false): string {
    return cn(
      itemSlot,
      split &&
        'overflow-hidden rounded-[var(--radius-md)] border border-[var(--svadmin-collapse-border-color,var(--border))] bg-[var(--svadmin-collapse-bg,var(--card))]',
      isNative &&
        'svadmin-collapse__native-details [interpolate-size:allow-keywords] [&>summary]:list-none [&>summary::-webkit-details-marker]:hidden [&::details-content]:overflow-clip [&::details-content]:[block-size:0] [&::details-content]:transition-[block-size,content-visibility] [&::details-content]:duration-[var(--svadmin-motion-standard,180ms)] [&::details-content]:[transition-behavior:allow-discrete] open:[&::details-content]:[block-size:auto] motion-reduce:[&::details-content]:transition-none',
    );
  }

  function getHeaderClass(headerSlot: string): string {
    return cn(
      headerSlot,
      'flex w-full items-center',
      isTransparentHeader
        ? 'bg-transparent'
        : 'bg-[var(--svadmin-collapse-header-bg,var(--svadmin-fill-1,var(--muted)))]',
    );
  }

  function getTriggerClass(triggerSlot: string, open: boolean): string {
    const sizeClass =
      size === 'mini'
        ? 'px-2 py-1 text-[length:var(--svadmin-text-caption,0.75rem)]'
        : size === 'small'
          ? 'px-2.5 py-1.5 text-[length:var(--svadmin-text-caption,0.75rem)]'
          : size === 'large'
            ? 'px-4 py-3 text-[length:var(--svadmin-text-section,1rem)]'
            : 'px-[13px] py-2 text-[length:var(--svadmin-text-body)]';
    return cn(
      triggerSlot,
      'flex min-w-0 flex-1 cursor-pointer items-center gap-[var(--svadmin-space-2)] border-0 text-start leading-[var(--svadmin-control-h-mini)] text-foreground focus-visible:bg-[var(--svadmin-fill-2,var(--muted))] focus-visible:outline-[length:var(--svadmin-focus-width,2px)] focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100',
      isTransparentHeader
        ? 'bg-transparent hover:bg-[var(--svadmin-collapse-header-hover-bg,var(--svadmin-fill-2,var(--muted)))]'
        : 'bg-[var(--svadmin-collapse-header-bg,var(--svadmin-fill-1,var(--muted)))] hover:bg-[var(--svadmin-collapse-header-hover-bg,var(--svadmin-fill-2,var(--muted)))]',
      sizeClass,
      open && 'is-open',
    );
  }

  function getIconClass(iconSlot: string, open: boolean): string {
    return cn(
      iconSlot,
      'inline-flex flex-none text-muted-foreground transition-transform duration-[var(--svadmin-motion-fast)] ease-[var(--svadmin-motion-easing)] motion-reduce:transition-none',
      open && 'rotate-180',
    );
  }

  function getContentClass(contentSlot: string, open: boolean): string {
    return cn(
      contentSlot,
      'grid border-t bg-card text-[length:var(--svadmin-text-body)] leading-[var(--svadmin-leading-body)] text-muted-foreground transition-[grid-template-rows,border-color] duration-[var(--svadmin-motion-standard)] ease-[var(--svadmin-motion-easing)] motion-reduce:transition-none',
      open ? 'grid-rows-[1fr] border-border' : 'grid-rows-[0fr] border-transparent',
    );
  }

  function getBodyClass(bodySlot: string, open: boolean): string {
    const padInline =
      size === 'mini'
        ? 'px-[var(--svadmin-space-2,0.5rem)]'
        : size === 'small'
          ? 'px-[var(--svadmin-space-3,0.75rem)]'
          : size === 'large'
            ? 'px-[var(--svadmin-space-5,1.25rem)]'
            : 'px-[var(--svadmin-space-4)]';
    return cn(
      bodySlot,
      'min-h-0 overflow-hidden',
      padInline,
      open && 'pt-[var(--svadmin-space-3)] pb-[var(--svadmin-space-4)]',
    );
  }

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
    get bordered() { return bordered; },
    get ghost() { return ghost; },
    get split() { return Boolean(split); },
    get anatomy() { return anatomy; },
    isOpen: isOpenById,
    shouldMount: shouldMountById,
    toggle,
  });
</script>

{#snippet collapseBody()}
  {@const slots = anatomy.classes}
  <div
    class={cn(getRootClass(slots.root), className)}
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
          class={getItemClass(slots.item, true)}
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
            class={getTriggerClass(slots.trigger, open)}
            style={anatomy.styles.trigger}
            aria-disabled={item.disabled || collapsible === 'disabled' ? 'true' : undefined}
            onclick={(ev) => {
              if (item.disabled || collapsible === 'disabled') ev.preventDefault();
            }}
          >
            {#if showExpandIcon && expandIconPosition === 'left'}
              <span class={getIconClass(slots.icon, open)} style={anatomy.styles.icon} aria-hidden="true">
                {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
              </span>
            {/if}
            <span class="svadmin-collapse__label grid min-w-0 flex-1 gap-[0.1rem]">
              <strong class={cn('text-[length:var(--svadmin-text-body)]', open ? 'font-medium' : 'font-normal')}>{item.title}</strong>
              {#if item.description}<small class="text-[length:var(--svadmin-text-caption)] text-muted-foreground">{item.description}</small>{/if}
            </span>
            {#if item.extra}
              <span class="svadmin-collapse__extra me-[var(--svadmin-space-2,0.5rem)] inline-flex shrink-0 items-center text-[length:var(--svadmin-text-caption,0.75rem)] text-muted-foreground">{@render item.extra()}</span>
            {/if}
            {#if showExpandIcon && expandIconPosition === 'right'}
              <span class={getIconClass(slots.icon, open)} style={anatomy.styles.icon} aria-hidden="true">
                {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
              </span>
            {/if}
          </summary>
          <div id={panelId} class={getBodyClass(slots.body, open)} style={anatomy.styles.body}>
            {@render item.content()}
          </div>
        </details>
      {:else}
      <section class={getItemClass(slots.item)} style={anatomy.styles.item} data-state={open ? 'open' : 'closed'}>
        <div class={getHeaderClass(slots.header)} style={anatomy.styles.header} data-state={open ? 'open' : 'closed'}>
          <button
            type="button"
            class={getTriggerClass(slots.trigger, open)}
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
                class={getIconClass(slots.icon, open)}
                style={anatomy.styles.icon}
                aria-hidden="true"
                onclick={collapsible === 'icon' ? (e) => { e.stopPropagation(); toggle(item.id, item.disabled); } : undefined}
              >
                {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
              </span>
            {/if}
            <span class="svadmin-collapse__label grid min-w-0 flex-1 gap-[0.1rem]">
              <strong class={cn('text-[length:var(--svadmin-text-body)]', open ? 'font-medium' : 'font-normal')}>{item.title}</strong>
              {#if item.description}<small class="text-[length:var(--svadmin-text-caption)] text-muted-foreground">{item.description}</small>{/if}
            </span>
            {#if showExpandIcon && expandIconPosition === 'right'}
              <span
                class={getIconClass(slots.icon, open)}
                style={anatomy.styles.icon}
                aria-hidden="true"
                onclick={collapsible === 'icon' ? (e) => { e.stopPropagation(); toggle(item.id, item.disabled); } : undefined}
              >
                {#if expandIcon}{@render expandIcon()}{:else}<ChevronDown class="svadmin-collapse__chevron" size={16} />{/if}
              </span>
            {/if}
          </button>
          {#if item.extra}
            <div class="svadmin-collapse__extra me-[var(--svadmin-space-2,0.5rem)] inline-flex shrink-0 items-center text-[length:var(--svadmin-text-caption,0.75rem)] text-muted-foreground">
              {@render item.extra()}
            </div>
          {/if}
        </div>
        {#if shouldMountById(item.id)}
          <div
            id={panelId}
            class={getContentClass(slots.content, open)}
            style={anatomy.styles.content}
            data-state={open ? 'open' : 'closed'}
            inert={!open}
            aria-hidden={!open}
          >
            <div class={getBodyClass(slots.body, open)} style={anatomy.styles.body}>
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
