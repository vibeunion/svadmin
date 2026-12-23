<script lang="ts">
  import { Loader2, Search, X } from '@lucide/svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import { hasComponentConfig, useComponentConfig, resolveControlSize, type ControlVariant } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';

  let {
    value = $bindable(''),
    placeholder = '',
    disabled: disabledProp,
    loading = false,
    allowClear = false,
    enterButton = false,
    size: sizeProp,
    variant: variantProp,
    status,
    class: className = '',
    onsearch,
    onchange,
    oninput,
  }: {
    value?: string;
    placeholder?: string;
    disabled?: boolean | undefined;
    loading?: boolean;
    allowClear?: boolean;
    enterButton?: boolean | string;
    size?: 'mini' | 'small' | 'sm' | 'md' | 'default' | 'large' | 'lg';
    variant?: ControlVariant | undefined;
    status?: 'error' | 'warning' | 'normal' | undefined;
    class?: string;
    onsearch?: ((value: string) => void) | undefined;
    onchange?: (value: string) => void;
    oninput?: (event: Event) => void;
  } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const activeLocale = $derived(
    resolveComponentLocale({ configLocale: provided ? config.locale : undefined, i18nLocale: i18n.locale }),
  );

  function searchText(key: string, en: string, zh: string): string {
    const override = config.localeMessages?.[key];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t(key) : translateForLocale(activeLocale, key);
    if (translated && translated !== key) {
      return normalizedTarget.startsWith('zh') && translated === en ? zh : translated;
    }
    return normalizedTarget.startsWith('zh') ? zh : en;
  }

  const clearSearchLabel = $derived(searchText('common.clear', 'Clear', '清除'));
  const searchLabel = $derived(searchText('common.search', 'Search', '搜索'));
  const disabled = $derived(Boolean(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false));
  const variant = $derived(variantProp ?? config.componentDefaults['Input']?.variant ?? config.variant);
  const resolvedSize = $derived(
    resolveControlSize(
      sizeProp === 'md' ? 'default' : sizeProp ?? formCtx?.size(),
      config.componentDefaults['Input']?.size,
      config.componentSize,
      config.density,
    ),
  );
  const buttonSize = $derived<'sm' | 'default' | 'lg'>(
    resolvedSize === 'mini' || resolvedSize === 'compact' ? 'sm' : resolvedSize === 'lg' ? 'lg' : 'default',
  );
  const heightClass = $derived(
    resolvedSize === 'mini'
      ? 'h-6 text-xs'
      : resolvedSize === 'compact'
        ? 'h-7 text-xs'
        : resolvedSize === 'lg'
          ? 'h-9 text-sm'
          : 'h-8 text-sm',
  );

  const surfaceClass = $derived(
    disabled
      ? 'border-transparent bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] cursor-not-allowed'
      : variant === 'outlined'
        ? cn(
            'bg-card focus-within:border-[var(--ring)]',
            status === 'error'
              ? 'border-destructive focus-within:border-destructive'
              : status === 'warning'
                ? 'border-warning focus-within:border-warning'
                : 'border-input',
          )
        : variant === 'borderless'
          ? 'border-transparent bg-transparent'
          : variant === 'underlined'
            ? cn(
                'rounded-none border-0 border-b bg-transparent focus-within:border-b-[var(--ring)]',
                status === 'error' ? 'border-b-destructive' : status === 'warning' ? 'border-b-warning' : 'border-b-input',
              )
            : status === 'error'
              ? 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)] focus-within:border-destructive focus-within:bg-card'
              : status === 'warning'
                ? 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)] focus-within:border-warning focus-within:bg-card'
                : 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)] focus-within:border-[var(--ring)] focus-within:bg-card',
  );

  function triggerSearch(): void {
    if (disabled || loading) return;
    onsearch?.(value);
  }
</script>

<div
  class={cn('svadmin-input-search inline-flex w-full items-stretch', className)}
  data-svadmin-component="InputSearch"
  data-variant={variant}
  data-disabled={disabled ? 'true' : undefined}
  data-enter-button={enterButton ? 'true' : undefined}
  data-status={status && status !== 'normal' ? status : undefined}
>
  <div
    class={cn(
      'flex min-w-0 flex-1 items-center border transition-colors',
      heightClass,
      enterButton ? 'rounded-s-[2px] rounded-e-none border-e-0' : 'rounded-[2px]',
      surfaceClass,
    )}
  >
    <Input
      bind:value
      {placeholder}
      {disabled}
      variant="borderless"
      size={resolvedSize}
      class="min-w-0 flex-1 rounded-none !border-0 !bg-transparent !shadow-none !outline-none focus-visible:!outline-none focus-visible:!ring-0"
      oninput={(e: Event) => {
        oninput?.(e);
        if (e.currentTarget instanceof HTMLInputElement) onchange?.(e.currentTarget.value);
      }}
      onkeydown={(e: KeyboardEvent) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          triggerSearch();
        }
      }}
    />
    {#if allowClear && value && !disabled}
      <button
        type="button"
        class="me-1 inline-flex size-4 shrink-0 items-center justify-center rounded-full border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
        aria-label={clearSearchLabel}
        onclick={() => {
          value = '';
          onchange?.('');
          onsearch?.('');
        }}
      >
        <X class="size-3.5" aria-hidden="true" />
      </button>
    {/if}
    {#if !enterButton}
      <button
        type="button"
        disabled={disabled || loading}
        aria-label={searchLabel}
        class="me-2 inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
        onclick={triggerSearch}
      >
        {#if loading}
          <Loader2 class="size-3.5 animate-spin" aria-hidden="true" />
        {:else}
          <Search class="size-3.5" aria-hidden="true" />
        {/if}
      </button>
    {/if}
  </div>

  {#if enterButton}
    <Button
      type="button"
      variant="default"
      size={buttonSize}
      disabled={disabled || loading}
      class={cn('shrink-0 rounded-s-none rounded-e-[2px] border-0 shadow-none', heightClass)}
      aria-label={typeof enterButton === 'string' ? enterButton : searchLabel}
      onclick={triggerSearch}
    >
      {#if loading}
        <Loader2 class="size-4 animate-spin" aria-hidden="true" />
      {:else if typeof enterButton === 'string'}
        {enterButton}
      {:else}
        <Search class="size-4" aria-hidden="true" />
      {/if}
    </Button>
  {/if}
</div>
