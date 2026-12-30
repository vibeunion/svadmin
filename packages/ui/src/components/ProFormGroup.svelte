<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { gridColStyle, gridRowStyle, type ProFormColProps, type ProFormRowProps } from './auto-form-pro-utils.js';
  import { provideProFormContext, useOptionalProFormContext } from './pro-form/pro-form-context.svelte.js';

  interface Props {
    title?: string | undefined;
    subTitle?: string | undefined;
    grid?: boolean | undefined;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    collapsible?: boolean | undefined;
    defaultCollapsed?: boolean | undefined;
    extra?: Snippet | undefined;
    children?: Snippet | undefined;
    class?: string | undefined;
  }

  let {
    title,
    subTitle,
    grid,
    rowProps,
    colProps,
    disabled,
    readonly,
    size,
    collapsible = false,
    defaultCollapsed = false,
    extra,
    children,
    class: className = '',
  }: Props = $props();

  const parentCtx = useOptionalProFormContext();
  const effectiveGrid = $derived(grid ?? parentCtx?.grid ?? false);
  const effectiveColProps = $derived(colProps ?? parentCtx?.colProps);
  const effectiveDisabled = $derived(disabled ?? parentCtx?.disabled ?? false);
  const effectiveReadonly = $derived(readonly ?? parentCtx?.readonly ?? false);
  const effectiveSize = $derived(size ?? parentCtx?.size ?? 'default');

  let localValues = $state<Record<string, unknown>>({});
  provideProFormContext({
    get values() { return parentCtx ? parentCtx.values : localValues; },
    get errors() { return parentCtx ? parentCtx.errors : {}; },
    get readonly() { return effectiveReadonly; },
    get disabled() { return effectiveDisabled; },
    get size() { return effectiveSize; },
    get layout() { return parentCtx ? parentCtx.layout : ('vertical' as const); },
    get grid() { return effectiveGrid; },
    get colProps() { return effectiveColProps; },
    get submitting() { return parentCtx ? parentCtx.submitting : false; },
    ...(parentCtx?.validateTrigger !== undefined ? { get validateTrigger() { return parentCtx.validateTrigger; } } : {}),
    get formRef() { return parentCtx?.formRef; },
    getValue(name) { return parentCtx ? parentCtx.getValue(name) : localValues[name]; },
    setValue(name, next) {
      if (parentCtx) parentCtx.setValue(name, next);
      else localValues = { ...localValues, [name]: next };
    },
    registerField(name, getRules) {
      return parentCtx ? parentCtx.registerField(name, getRules) : () => {};
    },
    registerTransform(name, fn) {
      return parentCtx?.registerTransform ? parentCtx.registerTransform(name, fn) : () => {};
    },
    registerConvertValue(name, fn) {
      return parentCtx?.registerConvertValue ? parentCtx.registerConvertValue(name, fn) : () => {};
    },
    notifyFieldBlur(name) { parentCtx?.notifyFieldBlur?.(name); },
    validateField(name) { return parentCtx ? parentCtx.validateField(name) : Promise.resolve(true); },
    validateAll() { return parentCtx ? parentCtx.validateAll() : Promise.resolve(true); },
    reset() { parentCtx?.reset(); },
    submit() { return parentCtx ? parentCtx.submit() : Promise.resolve(); },
  });

  let collapsed = $state(untrack(() => defaultCollapsed));
  const rowStyle = $derived(gridRowStyle(rowProps));
  const defaultSpan = $derived(effectiveColProps?.span);
  const outerGridStyle = $derived(
    parentCtx?.grid ? (gridColStyle(colProps) ?? 'grid-column: span 24 / span 24;') : undefined,
  );
</script>

<fieldset
  disabled={effectiveDisabled}
  class={cn(
    'svadmin-pro-form-group rounded-md border border-border/60 bg-[var(--svadmin-pro-form-group-bg,var(--card))] gap-[var(--svadmin-pro-form-group-gap,1rem)] p-4',
    parentCtx?.grid && !colProps && 'col-span-24',
    className,
  )}
  style={outerGridStyle}
  data-svadmin-component="ProFormGroup"
  data-grid={effectiveGrid ? 'true' : undefined}
  data-collapsed={collapsed ? 'true' : undefined}
  data-col-span={defaultSpan}
>
  {#if title || extra || collapsible}
    <div class="mb-3 flex items-center justify-between gap-2 border-b border-border/40 pb-2">
      <div class="flex min-w-0 items-center gap-2">
        {#if collapsible}
          <button
            type="button"
            class="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-muted"
            aria-expanded={!collapsed}
            aria-label={title ?? 'Toggle group'}
            onclick={() => { collapsed = !collapsed; }}
          >
            <ChevronDown class={cn('h-3.5 w-3.5 transition-transform', collapsed && '-rotate-90')} />
          </button>
        {/if}
        {#if title}
          <legend class="text-sm font-medium text-foreground">{title}</legend>
        {/if}
        {#if subTitle}
          <span class="text-xs text-muted-foreground">{subTitle}</span>
        {/if}
      </div>
      {#if extra}
        <div class="flex items-center gap-2">{@render extra()}</div>
      {/if}
    </div>
  {/if}
  {#if !collapsed}
    <div
      class={cn(effectiveGrid ? 'grid grid-cols-24 gap-4' : 'grid grid-cols-1 gap-4')}
      style={rowStyle}
    >
      {@render children?.()}
    </div>
  {/if}
</fieldset>
