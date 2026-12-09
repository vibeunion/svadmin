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
  const activeLocale = $derived(resolveComponentLocale({ configLocale: provided ? config.locale : undefined, i18nLocale: i18n.locale }));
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
  const variant = $derived(variantProp ?? config.componentDefaults['Input']?.variant ?? config.variant ?? 'outlined');
  const resolvedSize = $derived(
    resolveControlSize(sizeProp === 'md' ? 'default' : sizeProp ?? formCtx?.size(), config.componentDefaults['Input']?.size, config.componentSize, config.density),
  );
  const buttonSize = $derived<'sm' | 'default' | 'lg'>(
    resolvedSize === 'mini' || resolvedSize === 'compact' ? 'sm' : resolvedSize === 'lg' ? 'lg' : 'default',
  );

  function triggerSearch() {
    if (disabled || loading) return;
    onsearch?.(value);
  }
</script>

<div
  class={cn(
    'svadmin-input-search inline-flex items-stretch',
    enterButton && 'rounded-[2px] border border-input bg-card overflow-hidden focus-within:ring-1 focus-within:ring-ring',
    enterButton && disabled && 'bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] border-border cursor-not-allowed',
    status === 'error' && enterButton && 'border-destructive focus-within:ring-destructive',
    status === 'warning' && enterButton && 'border-warning focus-within:ring-warning',
    className,
  )}
  data-svadmin-component="InputSearch"
  data-variant={variant}
  data-disabled={disabled ? 'true' : undefined}
  data-enter-button={enterButton ? 'true' : undefined}
  data-status={status && status !== 'normal' ? status : undefined}
>
  <div class="relative flex-1 min-w-0">
    <Input
      bind:value
      {placeholder}
      {disabled}
      {variant}
      status={enterButton ? undefined : status}
      size={resolvedSize}
      class={cn(
        enterButton ? 'rounded-none border-0 shadow-none focus-visible:ring-0' : '',
        allowClear && value ? 'pe-8' : '',
      )}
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
        class="absolute inset-y-0 end-2 flex items-center text-muted-foreground hover:text-foreground"
        aria-label={clearSearchLabel}
        onclick={() => {
          value = '';
          onchange?.('');
          onsearch?.('');
        }}
      >
        <X class="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    {/if}
  </div>
  <Button
    type="button"
    variant={enterButton ? 'default' : 'outline'}
    size={buttonSize}
    disabled={disabled || loading}
    class={cn(enterButton ? 'rounded-none border-0 shadow-none' : 'ms-1.5 rounded-[2px]')}
    aria-label={typeof enterButton === 'string' ? enterButton : searchLabel}
    onclick={triggerSearch}
  >
    {#if loading}
      <Loader2 class="h-4 w-4 animate-spin" aria-hidden="true" />
    {:else if typeof enterButton === 'string'}
      {enterButton}
    {:else}
      <Search class="h-4 w-4" aria-hidden="true" />
    {/if}
  </Button>
</div>
