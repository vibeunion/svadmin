<script lang="ts">
  import { getContext, hasContext, setContext, untrack, type Snippet } from 'svelte';
  import { ChevronRight, HelpCircle, Loader2 } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './ConfigProvider.svelte';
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
  }

  export interface ProCardTabsConfig {
    items?: ProCardTab[] | undefined;
    activeKey?: string | undefined;
    defaultActiveKey?: string | undefined;
    onChange?: ((key: string) => void) | undefined;
    type?: 'line' | 'card' | undefined;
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
    tabPosition?: 'top' | 'bottom';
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

  const tabItems = $derived<ProCardTab[]>(Array.isArray(tabs) ? tabs : (tabs?.items ?? []));
  const resolvedTabsType = $derived<'line' | 'card'>((!Array.isArray(tabs) && tabs?.type) ? tabs.type : tabsType);
  const controlledTabKey = $derived(activeTabKey !== undefined ? activeTabKey : (!Array.isArray(tabs) ? tabs?.activeKey : undefined));

  let internalActiveTab = $state(untrack(() => activeTabKey ?? (!Array.isArray(tabs) ? (tabs?.activeKey ?? tabs?.defaultActiveKey ?? tabs?.items?.[0]?.key) : tabs?.[0]?.key)));
  const currentTab = $derived(controlledTabKey !== undefined ? controlledTabKey : internalActiveTab);

  setContext('svadmin-procard-tabs', () => currentTab);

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
    Boolean(title || subTitle || tooltip || extra || collapsible || tabItems.length > 0)
  );

  const isScalarColSpan = $derived(typeof colSpan === 'number' || typeof colSpan === 'string');

  const responsiveColSpanCss = $derived.by(() => {
    if (colSpan === undefined || isScalarColSpan) return '';
    const bp = colSpan as ProCardColSpanBreakpoints;
    const formatBp = (val: number | string | undefined): string | undefined => {
      if (val === undefined) return undefined;
      if (typeof val === 'number') return `span ${Math.max(1, Math.min(24, val))} / span ${Math.max(1, Math.min(24, val))}`;
      return undefined;
    };
    const xs = formatBp(bp.xs);
    const sm = formatBp(bp.sm) ?? xs;
    const md = formatBp(bp.md) ?? sm;
    const lg = formatBp(bp.lg) ?? md;
    const xl = formatBp(bp.xl) ?? lg;
    const xxl = formatBp(bp.xxl) ?? xl;
    return [
      xs ? `--procard-col-xs:${xs}` : '',
      sm ? `--procard-col-sm:${sm}` : '',
      md ? `--procard-col-md:${md}` : '',
      lg ? `--procard-col-lg:${lg}` : '',
      xl ? `--procard-col-xl:${xl}` : '',
      xxl ? `--procard-col-xxl:${xxl}` : '',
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

  const mergedRootStyle = $derived([colSpanStyle, inlineStyle].filter(Boolean).join(';') || undefined);

  const resolvedGutterStyle = $derived.by(() => {
    if (gutter === undefined) return '';
    const [gx, gy] = Array.isArray(gutter) ? gutter : [gutter, gutter];
    return `gap: ${gy}px ${gx}px;`;
  });
</script>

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
  data-direction={direction}
  onclick={checked !== undefined && oncheckedchange ? () => oncheckedchange(!checked) : undefined}
  class={cn(
    'relative flex flex-col transition-all duration-200',
    !isScalarColSpan && colSpan !== undefined && 'svadmin-procard-responsive-span',
    ghost
      ? 'bg-transparent border-0 shadow-none'
      : cn(
          type === 'inner' ? 'bg-muted/20 text-card-foreground rounded-[4px]' : 'bg-card text-card-foreground rounded-[4px]',
          bordered && 'border border-border',
          hoverable && 'hover:shadow-md hover:border-primary/40 cursor-pointer',
          checked && 'border-primary ring-2 ring-primary/20 bg-primary/5',
        ),
    className
  )}
  {...restProps}
  style={mergedRootStyle}
>
  {#if loading}
    <div
      role="status"
      aria-label={loadingLabel}
      class="absolute inset-0 z-20 flex items-center justify-center bg-card/60 backdrop-blur-[1px] rounded-[4px]"
    >
      <Loader2 class="h-6 w-6 animate-spin text-primary" />
    </div>
  {/if}

  {#if cover}
    <div class="svadmin-procard__cover overflow-hidden rounded-t-[4px]" data-slot="procard-cover">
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
        headerClass
      )}
      style={headerStyle}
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
              class={cn('font-semibold text-foreground truncate', size === 'small' ? 'text-xs' : 'text-sm')}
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
        {#if tabItems.length > 0}
          <div class={cn(
            'flex items-center flex-wrap gap-1 max-w-full',
            resolvedTabsType === 'card'
              ? 'bg-muted/60 p-0.5 rounded-[4px] border border-border/40'
              : 'border-b border-border/60',
            tabPosition === 'bottom' && 'order-last w-full pt-1',
          )}>
            {#each tabItems as tab (tab.key)}
              {@const active = currentTab === tab.key}
              <button
                type="button"
                disabled={tab.disabled}
                class={cn(
                  'px-2.5 py-1 text-xs font-medium transition-colors',
                  resolvedTabsType === 'card'
                    ? cn('rounded-[2px]', active ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground')
                    : cn('border-b-2 -mb-px', active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'),
                  tab.disabled && 'opacity-50 cursor-not-allowed'
                )}
                onclick={(e) => {
                  e.stopPropagation();
                  handleTabSelect(tab.key, tab.disabled);
                }}
              >
                {tab.label}
              </button>
            {/each}
          </div>
        {/if}

        {#if extra}
          <div class="flex items-center gap-1.5 text-xs text-muted-foreground" onclick={(e) => e.stopPropagation()} role="none">
            {@render extra()}
          </div>
        {/if}
      </div>
    </div>
  {/if}

  <!-- Body Content -->
  {#if !isCollapsed}
    <div
      class={cn(
        'flex-1',
        ghost ? '' : (size === 'small' ? 'p-3' : 'p-4'),
        split === 'vertical' && 'flex flex-row divide-x divide-border',
        split === 'horizontal' && 'flex flex-col divide-y divide-border',
        layout === 'center' && 'flex flex-col items-center justify-center text-center',
        direction === 'row' && !split && layout !== 'center' && (wrap ? 'flex flex-wrap' : 'grid grid-cols-24'),
        bodyClass
      )}
      style={`${resolvedGutterStyle}${bodyStyle ?? ''}`}
    >
      {#if children}
        {@render children()}
      {/if}
    </div>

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
  @media (min-width: 40rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-sm, var(--procard-col-xs, span 24 / span 24)); }
  }
  @media (min-width: 48rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-md, var(--procard-col-sm, span 24 / span 24)); }
  }
  @media (min-width: 64rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-lg, var(--procard-col-md, span 24 / span 24)); }
  }
  @media (min-width: 80rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-xl, var(--procard-col-lg, span 24 / span 24)); }
  }
  @media (min-width: 96rem) {
    .svadmin-procard-responsive-span { grid-column: var(--procard-col-xxl, var(--procard-col-xl, span 24 / span 24)); }
  }
</style>
