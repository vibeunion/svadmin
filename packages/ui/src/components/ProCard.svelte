<script lang="ts">
  import { getContext, hasContext, setContext, untrack, type Snippet } from 'svelte';
  import { ChevronRight, HelpCircle, Loader2, Plus, X } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { resolveIcon } from '../icons.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';

  export interface ProCardColSpanBreakpoints {
    xs?: number | string;
    sm?: number | string;
    md?: number | string;
    lg?: number | string;
    xl?: number | string;
    xxl?: number | string;
  }

  export interface ProCardTab {
    key: string;
    label: string;
    disabled?: boolean;
    icon?: string | Snippet | undefined;
    closable?: boolean | undefined;
    onClose?: ((key: string) => void) | undefined;
  }

  export interface ProCardTabsConfig {
    items?: ProCardTab[] | undefined;
    activeKey?: string | undefined;
    defaultActiveKey?: string | undefined;
    onChange?: ((key: string) => void) | undefined;
    onEdit?: ((targetKey: string | undefined, action: 'add' | 'remove') => void) | undefined;
    type?: 'line' | 'card' | 'editable-card' | undefined;
    hideAdd?: boolean | undefined;
    destroyInactiveTabPane?: boolean | undefined;
  }

  export interface ProCardProps {
    /** Title of the card header */
    title?: string | Snippet;
    /** Subtitle or secondary description */
    subTitle?: string | Snippet;
    /** Information tooltip description displayed next to the title */
    tooltip?: string;
    /** Extra actions or elements in the top right of the header */
    extra?: Snippet;
    /** Bottom actions slot */
    actions?: Snippet;
    /** Cover media slot displayed at top */
    cover?: Snippet;
    /** Custom style for header */
    headerStyle?: string;
    /** Custom style for body */
    bodyStyle?: string;
    /** Whether the card has an outer border */
    bordered?: boolean;
    /** Whether header divider border is rendered explicitly */
    headerBordered?: boolean;
    /** Whether the card elevates on hover */
    hoverable?: boolean;
    /** Ghost mode: removes background, border, and padding for seamless grid nesting */
    ghost?: boolean;
    /** Whether the card can be collapsed */
    collapsible?: boolean;
    /** Controlled collapsed state */
    collapsed?: boolean;
    /** Initial default collapsed state */
    defaultCollapsed?: boolean;
    /** Callback when collapsed state toggles */
    oncollapse?: (collapsed: boolean) => void;
    /** Split layout for child elements */
    split?: 'vertical' | 'horizontal';
    /** Tab items array or ProCard tabs config object */
    tabs?: ProCardTab[] | ProCardTabsConfig;
    /** Tab strip visual style */
    tabsType?: 'line' | 'card';
    /** Tab strip placement */
    tabPosition?: 'top' | 'bottom' | 'left' | 'right';
    /** Controlled active tab key */
    activeTabKey?: string;
    /** Callback when active tab changes */
    ontabchange?: (key: string) => void;
    /** Allow wrapping child cards in row direction */
    wrap?: boolean;
    /** Size tier of the card */
    size?: 'default' | 'small';
    /** Card surface variant */
    type?: 'default' | 'inner';
    /** Loading indicator */
    loading?: boolean;
    /** 24-grid column span (number, fraction/px/percent string, or responsive breakpoints) */
    colSpan?: number | string | ProCardColSpanBreakpoints;
    /** Inner gutter between child cards (px or [horizontal, vertical]) */
    gutter?: number | [number, number];
    /** Flex direction when acting as a group container */
    direction?: 'row' | 'column';
    /** Content alignment layout */
    layout?: 'default' | 'center';
    /** Selectable checked state */
    checked?: boolean;
    /** Callback when selectable checked state toggles */
    oncheckedchange?: (checked: boolean) => void;
    /** Additional class names for header */
    headerClass?: string;
    /** Additional class names for card body */
    bodyClass?: string;
    /** Additional root class names */
    class?: string;
    /** Inline style for root container */
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Card'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Card'>> | undefined;
    /** Body content slot */
    children?: Snippet;
    [key: string]: unknown;
  }

  let {
    title,
    subTitle,
    tooltip,
    extra,
    actions,
    cover,
    headerStyle,
    bodyStyle,
    bordered = true,
    headerBordered = false,
    hoverable = false,
    ghost = false,
    collapsible = false,
    collapsed,
    defaultCollapsed = false,
    oncollapse,
    split,
    tabs,
    tabsType = 'card',
    tabPosition = 'top',
    activeTabKey = $bindable(),
    ontabchange,
    wrap = false,
    size = 'default',
    type = 'default',
    loading = false,
    colSpan,
    gutter,
    direction = 'column',
    layout = 'default',
    checked,
    oncheckedchange,
    headerClass = '',
    bodyClass = '',
    class: className = '',
    style: inlineStyle,
    classNames,
    styles: slotStyles,
    children,
    ...restProps
  }: ProCardProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const loadingLabel = $derived(componentText(i18n, hasComponentConfig() ? config.locale : i18n.locale, 'common.loading', config.localeMessages));
  const getParentSplit = hasContext('svadmin-procard-split')
    ? getContext<() => 'vertical' | 'horizontal' | undefined>('svadmin-procard-split')
    : undefined;
  const parentSplit = $derived(getParentSplit?.());
  setContext('svadmin-procard-split', () => split);

  let internalCollapsed = $state(untrack(() => defaultCollapsed));
  const isCollapsed = $derived(collapsed !== undefined ? collapsed : internalCollapsed);

  let registeredTabs = $state<ProCardTab[]>([]);
  let probeComplete = $state(
    untrack(() => !defaultCollapsed || Boolean(Array.isArray(tabs) ? tabs.length : tabs?.items?.length) || !children),
  );
  let probeUnmounting = false;

  setContext('svadmin-procard-tabs-registry', {
    register(pane: ProCardTab) {
      untrack(() => {
        registeredTabs = [...registeredTabs.filter((t) => t.key !== pane.key), pane];
      });
      return () => {
        if (probeUnmounting || isCollapsed) return;
        untrack(() => {
          registeredTabs = registeredTabs.filter((t) => t.key !== pane.key);
        });
      };
    },
  });

  $effect(() => {
    if (probeComplete) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      probeUnmounting = true;
      probeComplete = true;
      queueMicrotask(() => {
        probeUnmounting = false;
      });
    });
    return () => {
      cancelled = true;
    };
  });

  const explicitTabItems = $derived<ProCardTab[]>(Array.isArray(tabs) ? tabs : (tabs?.items ?? []));
  const tabItems = $derived<ProCardTab[]>(explicitTabItems.length > 0 ? explicitTabItems : registeredTabs);
  const resolvedTabsType = $derived<'line' | 'card'>((!Array.isArray(tabs) && tabs?.type) ? (tabs.type === 'editable-card' ? 'card' : tabs.type) : tabsType);
  const canAddTabs = $derived(!Array.isArray(tabs) && Boolean(tabs?.onEdit) && !tabs?.hideAdd);
  const controlledTabKey = $derived(activeTabKey !== undefined ? activeTabKey : (!Array.isArray(tabs) ? tabs?.activeKey : undefined));

  let internalActiveTab = $state(untrack(() => activeTabKey ?? (!Array.isArray(tabs) ? (tabs?.activeKey ?? tabs?.defaultActiveKey ?? tabs?.items?.[0]?.key) : tabs?.[0]?.key)));
  const currentTab = $derived(controlledTabKey ?? internalActiveTab ?? tabItems[0]?.key);

  setContext('svadmin-procard-tabs', () => currentTab);
  setContext('svadmin-procard-destroy-inactive', () => (!Array.isArray(tabs) ? tabs?.destroyInactiveTabPane : undefined));

  const isCheckable = $derived(checked !== undefined && Boolean(oncheckedchange));
  const isClickable = $derived(isCheckable || typeof restProps['onclick'] === 'function');

  function toggleCollapse() {
    if (!collapsible) return;
    const next = !isCollapsed;
    if (collapsed === undefined) {
      internalCollapsed = next;
    }
    oncollapse?.(next);
  }

  function handleTabSelect(key: string, disabled?: boolean) {
    if (disabled) return;
    if (controlledTabKey === undefined) {
      internalActiveTab = key;
    }
    if (activeTabKey !== undefined) activeTabKey = key;
    ontabchange?.(key);
    if (!Array.isArray(tabs)) tabs?.onChange?.(key);
  }

  const hasHeader = $derived(
    Boolean(title || subTitle || tooltip || extra || collapsible || ((tabItems.length > 0 || canAddTabs) && tabPosition === 'top'))
  );

  const isScalarColSpan = $derived(typeof colSpan === 'number' || typeof colSpan === 'string');

  const responsiveColSpanCss = $derived.by(() => {
    if (colSpan === undefined || isScalarColSpan) return '';
    const bp = colSpan as ProCardColSpanBreakpoints;
    const formatGridBp = (val: number | string | undefined): string | undefined => {
      if (val === undefined) return undefined;
      if (typeof val === 'number') return `span ${Math.max(1, Math.min(24, val))} / span ${Math.max(1, Math.min(24, val))}`;
      return undefined;
    };
    const formatFlexBp = (val: number | string | undefined): string | undefined => {
      if (val === undefined) return undefined;
      if (typeof val === 'number') {
        const clamped = Math.max(1, Math.min(24, val));
        return `${Math.round((clamped / 24) * 10000) / 100}%`;
      }
      return val;
    };
    const xs = formatGridBp(bp.xs);
    const sm = formatGridBp(bp.sm) ?? xs;
    const md = formatGridBp(bp.md) ?? sm;
    const lg = formatGridBp(bp.lg) ?? md;
    const xl = formatGridBp(bp.xl) ?? lg;
    const xxl = formatGridBp(bp.xxl) ?? xl;
    const fxs = formatFlexBp(bp.xs);
    const fsm = formatFlexBp(bp.sm) ?? fxs;
    const fmd = formatFlexBp(bp.md) ?? fsm;
    const flg = formatFlexBp(bp.lg) ?? fmd;
    const fxl = formatFlexBp(bp.xl) ?? flg;
    const fxxl = formatFlexBp(bp.xxl) ?? fxl;
    return [
      xs ? `--procard-col-xs:${xs}` : '',
      sm ? `--procard-col-sm:${sm}` : '',
      md ? `--procard-col-md:${md}` : '',
      lg ? `--procard-col-lg:${lg}` : '',
      xl ? `--procard-col-xl:${xl}` : '',
      xxl ? `--procard-col-xxl:${xxl}` : '',
      fxs ? `--procard-flex-xs:${fxs}` : '',
      fsm ? `--procard-flex-sm:${fsm}` : '',
      fmd ? `--procard-flex-md:${fmd}` : '',
      flg ? `--procard-flex-lg:${flg}` : '',
      fxl ? `--procard-flex-xl:${fxl}` : '',
      fxxl ? `--procard-flex-xxl:${fxxl}` : '',
    ].filter(Boolean).join(';');
  });

  const resolvedColSpan = $derived.by(() => {
    if (colSpan === undefined) return undefined;
    if (typeof colSpan === 'number' || typeof colSpan === 'string') return colSpan;
    return colSpan.lg ?? colSpan.md ?? colSpan.sm ?? colSpan.xl ?? colSpan.xxl ?? colSpan.xs;
  });

  const colSpanStyle = $derived.by(() => {
    if (colSpan === undefined) {
      return parentSplit === 'vertical' ? 'flex: 1 1 0%; min-width: 0;' : '';
    }
    if (!isScalarColSpan) return responsiveColSpanCss ? `${responsiveColSpanCss};` : '';
    if (typeof resolvedColSpan === 'number') {
      const clamped = Math.max(1, Math.min(24, resolvedColSpan));
      if (parentSplit === 'vertical') {
        const pct = Math.round((clamped / 24) * 10000) / 100;
        return `flex: 0 0 ${pct}%; max-width: ${pct}%;`;
      }
      return `grid-column: span ${clamped} / span ${clamped};`;
    }
    if (typeof resolvedColSpan === 'string' && resolvedColSpan.endsWith('%')) {
      return `flex: 0 0 ${resolvedColSpan}; max-width: ${resolvedColSpan};`;
    }
    return `width: ${resolvedColSpan}; flex-shrink: 0;`;
  });

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Card',
      props: { type, size, ghost, bordered, hoverable, collapsible, collapsed: isCollapsed, loading, checked },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  const mergedRootStyle = $derived(joinInlineStyles(colSpanStyle || undefined, inlineStyle, anatomy.styles.root));

  const resolvedGutterStyle = $derived.by(() => {
    if (gutter === undefined) return '';
    const [gx, gy] = Array.isArray(gutter) ? gutter : [gutter, gutter];
    return `gap: ${gy}px ${gx}px;`;
  });
</script>

{#snippet proCardTabStrip()}
  {@const isVerticalTabs = tabPosition === 'left' || tabPosition === 'right'}
  <div
    role="tablist"
    aria-orientation={isVerticalTabs ? 'vertical' : 'horizontal'}
    data-tab-position={tabPosition}
    class={cn(
      'flex gap-1 max-w-full',
      isVerticalTabs ? 'flex-col items-stretch p-2 shrink-0' : 'items-center flex-wrap',
      resolvedTabsType === 'card'
        ? 'bg-muted/60 p-0.5 rounded-[4px] border border-border/40'
        : isVerticalTabs
          ? (tabPosition === 'left' ? 'border-e border-border/60' : 'border-s border-border/60')
          : tabPosition === 'bottom'
            ? 'border-t border-border/60 px-4 py-2'
            : 'border-b border-border/60',
    )}
  >
    {#each tabItems as tab (tab.key)}
      {@const active = currentTab === tab.key}
      {@const TabIcon = typeof tab.icon === 'string' ? resolveIcon(tab.icon) : undefined}
      <span class="inline-flex items-center">
        <button
          type="button"
          role="tab"
          aria-selected={active}
          disabled={tab.disabled}
          class={cn(
            'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium transition-colors text-start',
            resolvedTabsType === 'card'
              ? cn('rounded-[2px]', active ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground')
              : isVerticalTabs
                ? cn(tabPosition === 'left' ? 'border-e-2 -me-px' : 'border-s-2 -ms-px', active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')
                : cn('border-b-2 -mb-px', active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'),
            tab.disabled && 'opacity-50 cursor-not-allowed'
          )}
          onclick={(e) => {
            e.stopPropagation();
            handleTabSelect(tab.key, tab.disabled);
          }}
        >
          {#if typeof tab.icon === 'function'}
            {@render tab.icon()}
          {:else if TabIcon}
            <TabIcon class="size-3.5 shrink-0" aria-hidden="true" />
          {/if}
          <span>{tab.label}</span>
        </button>
        {#if tab.closable && !tab.disabled}
          <button
            type="button"
            data-procard-tab-close={tab.key}
            aria-label={`${i18n.t('common.close')} ${tab.label}`}
            class="ms-0.5 inline-flex size-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            onclick={(e) => {
              e.stopPropagation();
              tab.onClose?.(tab.key);
              if (!Array.isArray(tabs)) tabs?.onEdit?.(tab.key, 'remove');
            }}
          >
            <X class="size-3" aria-hidden="true" />
          </button>
        {/if}
      </span>
    {/each}
    {#if canAddTabs}
      <button
        type="button"
        data-procard-tab-add
        aria-label={componentText(i18n, hasComponentConfig() ? config.locale : i18n.locale, 'tabs.add', config.localeMessages)}
        class="ms-1 inline-flex size-6 shrink-0 items-center justify-center rounded-[2px] border border-border/60 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={(e) => {
          e.stopPropagation();
          if (!Array.isArray(tabs)) tabs?.onEdit?.(undefined, 'add');
        }}
      >
        <Plus class="size-3.5" aria-hidden="true" />
      </button>
    {/if}
  </div>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  data-svadmin-component="ProCard"
  data-card-type={type}
  data-ghost={ghost}
  data-collapsed={isCollapsed}
  data-header-bordered={headerBordered || type === 'inner' ? 'true' : undefined}
  data-layout={layout}
  data-checked={checked ? 'true' : undefined}
  data-size={size}
  data-col-span={resolvedColSpan === undefined ? undefined : String(resolvedColSpan)}
  data-responsive-span={!isScalarColSpan && colSpan !== undefined ? 'true' : undefined}
  data-parent-split={parentSplit}
  data-direction={direction}
  {...restProps}
  role={(restProps['role'] as string | undefined) ?? (isClickable ? 'button' : undefined)}
  tabindex={(restProps['tabindex'] as number | undefined) ?? (isClickable ? 0 : undefined)}
  aria-pressed={checked !== undefined ? checked : undefined}
  onclick={(e: MouseEvent) => {
    if (isCheckable) oncheckedchange?.(!checked);
    const ext = restProps['onclick'];
    if (typeof ext === 'function') (ext as (ev: MouseEvent) => void)(e);
  }}
  onkeydown={(e: KeyboardEvent) => {
    if (isClickable && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
      e.preventDefault();
      if (isCheckable) {
        oncheckedchange?.(!checked);
      } else {
        const extClick = restProps['onclick'];
        if (typeof extClick === 'function') (extClick as (ev: Event) => void)(e);
      }
    }
    const extKeydown = restProps['onkeydown'];
    if (typeof extKeydown === 'function') (extKeydown as (ev: KeyboardEvent) => void)(e);
  }}
  class={cn(
    'relative flex flex-col transition-all duration-200',
    !isScalarColSpan && colSpan !== undefined && 'svadmin-procard-responsive-span',
    ghost
      ? 'bg-transparent border-0 shadow-none'
      : cn(
          type === 'inner' ? 'bg-muted/20 text-card-foreground rounded-[4px]' : 'bg-card text-card-foreground rounded-[4px]',
          bordered && 'border border-border',
          (hoverable || isClickable) && 'hover:shadow-md hover:border-primary/40 cursor-pointer',
          checked && 'border-primary ring-2 ring-primary/20 bg-primary/5',
        ),
    anatomy.classes.root,
    className
  )}
  style={mergedRootStyle}
>
  {#if loading}
    <div
      role="status"
      aria-label={loadingLabel}
      class={cn("absolute inset-0 z-20 flex items-center justify-center bg-card/60 backdrop-blur-[1px] rounded-[4px]", anatomy.classes.loading)}
      style={anatomy.styles.loading}
    >
      <Loader2 class="h-6 w-6 animate-spin text-primary" />
    </div>
  {/if}

  {#if cover}
    <div class={cn("svadmin-procard__cover overflow-hidden rounded-t-[4px]", anatomy.classes.cover)} style={anatomy.styles.cover} data-slot="procard-cover">
      {@render cover()}
    </div>
  {/if}

  {#if hasHeader}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      class={cn(
        'flex items-center justify-between flex-wrap gap-2.5 transition-colors',
        type === 'inner' && 'bg-muted/40 border-b border-border/60',
        headerBordered && !isCollapsed && 'border-b border-border/60',
        size === 'small' ? 'px-3 py-2' : 'px-4 py-3',
        collapsible && 'cursor-pointer select-none hover:bg-muted/40',
        anatomy.classes.header,
        headerClass
      )}
      style={joinInlineStyles(headerStyle, anatomy.styles.header)}
      onclick={collapsible ? toggleCollapse : undefined}
      onkeydown={(e) => {
        if (collapsible && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          toggleCollapse();
        }
      }}
      role={collapsible ? 'button' : undefined}
      tabindex={collapsible ? 0 : undefined}
      aria-expanded={collapsible ? !isCollapsed : undefined}
    >
      <!-- Title & Subtitle Section -->
      <div class="flex items-center gap-2 min-w-0 flex-1">
        {#if collapsible}
          <ChevronRight
            class={cn(
              'h-4 w-4 text-muted-foreground transition-transform duration-200 shrink-0',
              !isCollapsed && 'rotate-90'
            )}
          />
        {/if}

        <div class="flex items-center gap-1.5 flex-wrap min-w-0">
          {#if title}
            <span
              class={cn('font-semibold text-foreground truncate', size === 'small' ? 'text-xs' : 'text-sm', anatomy.classes.title)}
              style={anatomy.styles.title}
              title={typeof title === 'string' ? title : undefined}
            >
              {#if typeof title === 'string'}
                {title}
              {:else}
                {@render title()}
              {/if}
            </span>
          {/if}

          {#if subTitle}
            <span
              class="text-xs text-muted-foreground font-normal truncate"
              title={typeof subTitle === 'string' ? subTitle : undefined}
            >
              {#if typeof subTitle === 'string'}
                {subTitle}
              {:else}
                {@render subTitle()}
              {/if}
            </span>
          {/if}

          {#if tooltip}
            <span title={tooltip} class="inline-flex text-muted-foreground hover:text-foreground cursor-help">
              <HelpCircle class="h-3.5 w-3.5" />
            </span>
          {/if}
        </div>
      </div>

      <!-- Tabs or Extra Section -->
      <div class="flex items-center flex-wrap gap-2 max-w-full min-w-0">
        {#if (tabItems.length > 0 || canAddTabs) && tabPosition === 'top'}
          {@render proCardTabStrip()}
        {/if}

        {#if extra}
          <div class={cn("flex items-center gap-1.5 text-xs text-muted-foreground", anatomy.classes.action)} style={anatomy.styles.action} onclick={(e) => e.stopPropagation()} role="none">
            {@render extra()}
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Body Content -->
  {#if isCollapsed && !probeComplete && explicitTabItems.length === 0 && children}
    <div class="hidden" hidden aria-hidden="true" data-procard-tab-probe>
      {@render children()}
    </div>
  {/if}
  {#if !isCollapsed}
    {@const isSideTabs = tabItems.length > 0 && (tabPosition === 'left' || tabPosition === 'right')}
    <div class={cn('flex-1 flex flex-col', isSideTabs && (tabPosition === 'right' ? 'flex-row-reverse' : 'flex-row'))}>
      {#if isSideTabs}
        {@render proCardTabStrip()}
      {/if}
      <div
        class={cn(
          'flex-1 min-w-0',
          ghost ? '' : (size === 'small' ? 'p-3' : 'p-4'),
          split === 'vertical' && cn('flex flex-row divide-x divide-border', wrap && 'flex-wrap'),
          split === 'horizontal' && 'flex flex-col divide-y divide-border',
          layout === 'center' && 'flex flex-col items-center justify-center text-center',
          direction === 'row' && !split && layout !== 'center' && 'grid grid-cols-24',
          anatomy.classes.body,
          bodyClass
        )}
        data-wrap={wrap ? 'true' : undefined}
        style={joinInlineStyles(`${resolvedGutterStyle}${bodyStyle ?? ''}` || undefined, anatomy.styles.body)}
      >
        {#if children}
          {@render children()}
        {/if}
      </div>
    </div>

    {#if tabItems.length > 0 && tabPosition === 'bottom'}
      {@render proCardTabStrip()}
    {/if}

    {#if actions}
      <div
        class={cn(
          'border-t border-border/60 bg-muted/20 flex items-center justify-end gap-2',
          size === 'small' ? 'px-3 py-2' : 'px-4 py-2.5'
        )}
      >
        {@render actions()}
      </div>
    {/if}
  {/if}
</div>

<style>
  .svadmin-procard-responsive-span {
    grid-column: var(--procard-col-xs, span 24 / span 24);
  }
  .svadmin-procard-responsive-span[data-parent-split='vertical'] {
    flex: 0 0 var(--procard-flex-xs, 100%);
    max-width: var(--procard-flex-xs, 100%);
  }
  @media (min-width: 40rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-sm, var(--procard-col-xs, span 24 / span 24)); }
    .svadmin-procard-responsive-span[data-parent-split='vertical'] {
      flex: 0 0 var(--procard-flex-sm, var(--procard-flex-xs, 100%));
      max-width: var(--procard-flex-sm, var(--procard-flex-xs, 100%));
    }
  }
  @media (min-width: 48rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-md, var(--procard-col-sm, span 24 / span 24)); }
    .svadmin-procard-responsive-span[data-parent-split='vertical'] {
      flex: 0 0 var(--procard-flex-md, var(--procard-flex-sm, var(--procard-flex-xs, 100%)));
      max-width: var(--procard-flex-md, var(--procard-flex-sm, var(--procard-flex-xs, 100%)));
    }
  }
  @media (min-width: 64rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-lg, var(--procard-col-md, span 24 / span 24)); }
    .svadmin-procard-responsive-span[data-parent-split='vertical'] {
      flex: 0 0 var(--procard-flex-lg, var(--procard-flex-md, var(--procard-flex-sm, 100%)));
      max-width: var(--procard-flex-lg, var(--procard-flex-md, var(--procard-flex-sm, 100%)));
    }
  }
  @media (min-width: 80rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-xl, var(--procard-col-lg, span 24 / span 24)); }
    .svadmin-procard-responsive-span[data-parent-split='vertical'] {
      flex: 0 0 var(--procard-flex-xl, var(--procard-flex-lg, var(--procard-flex-md, 100%)));
      max-width: var(--procard-flex-xl, var(--procard-flex-lg, var(--procard-flex-md, 100%)));
    }
  }
  @media (min-width: 96rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-xxl, var(--procard-col-xl, span 24 / span 24)); }
    .svadmin-procard-responsive-span[data-parent-split='vertical'] {
      flex: 0 0 var(--procard-flex-xxl, var(--procard-flex-xl, var(--procard-flex-lg, 100%)));
      max-width: var(--procard-flex-xxl, var(--procard-flex-xl, var(--procard-flex-lg, 100%)));
    }
  }
</style>
