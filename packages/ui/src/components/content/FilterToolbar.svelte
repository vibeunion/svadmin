<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Sheet from '../ui/sheet/index.js';
  import { Search, X, SlidersHorizontal, ChevronDown, ChevronUp } from '@lucide/svelte';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { Badge } from '../ui/badge/index.js';
  import { cn } from '../../utils.js';
  import { listText } from '../list-i18n.js';

  const uid = $props.id();

  interface Props {
    query?: string;
    placeholder?: string | undefined;
    clearLabel?: string | undefined;
    advancedLabel?: string | undefined;
    showSearch?: boolean;
    activeFilterCount?: number;
    advancedOpen?: boolean;
    onClear?: (() => void) | undefined;
    filters?: Snippet;
    actions?: Snippet;
    advanced?: Snippet;
    class?: string;
  }

  let {
    query = $bindable(''),
    placeholder,
    clearLabel,
    advancedLabel,
    showSearch = true,
    activeFilterCount = 0,
    advancedOpen = $bindable(false),
    onClear,
    filters,
    actions,
    advanced,
    class: className = '',
  }: Props = $props();

  let searchInput = $state<HTMLInputElement | null>(null);
  const advancedPanelId = `svadmin-filter-toolbar-advanced-${uid}`;
  const i18n = useTranslation();
  const resolvedPlaceholder = $derived(placeholder ?? listText(i18n, 'filterToolbar.search'));
  const resolvedClearLabel = $derived(clearLabel ?? listText(i18n, 'filterToolbar.clearSearch'));
  const resolvedAdvancedLabel = $derived(advancedLabel ?? listText(i18n, 'filterToolbar.filters'));
  let mobile = $state(false);
  function clearSearch(): void {
    query = '';
    searchInput?.focus();
    onClear?.();
  }
  onMount(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const update = () => { mobile = media.matches; };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  });
</script>

<div class={cn('svadmin-filter-toolbar', className)} data-svadmin-filter-toolbar data-advanced-open={advanced && advancedOpen ? 'true' : 'false'}>
  <div class="svadmin-filter-toolbar__row">
    {#if showSearch}
      <div class="svadmin-filter-toolbar__search">
        <Search class="svadmin-filter-toolbar__search-icon" aria-hidden="true" />
        <Input
          bind:value={query}
          bind:ref={searchInput}
          type="search"
          placeholder={resolvedPlaceholder}
          class="svadmin-filter-toolbar__input"
          aria-label={resolvedPlaceholder}
        />
        {#if query}
          <Button
            variant="ghost"
            size="icon-xs"
            class="svadmin-filter-toolbar__clear"
            aria-label={resolvedClearLabel}
            title={resolvedClearLabel}
            onclick={clearSearch}
          >
            <X class="svadmin-filter-toolbar__control-icon" aria-hidden="true" />
          </Button>
        {/if}
      </div>
    {/if}
    {#if filters && !mobile}
      <div class="svadmin-filter-toolbar__filters">
        {@render filters()}
      </div>
    {/if}
    {#if advanced || (mobile && filters)}
      <Button
        variant={advancedOpen ? 'secondary' : 'outline'}
        size="default"
        class="svadmin-filter-toolbar__toggle"
        onclick={() => advancedOpen = !advancedOpen}
        aria-expanded={advancedOpen}
        aria-controls={advancedPanelId}
      >
        <SlidersHorizontal class="svadmin-filter-toolbar__control-icon" aria-hidden="true" />
        <span>{resolvedAdvancedLabel}</span>
        {#if activeFilterCount > 0}
          <Badge variant="secondary" class="svadmin-filter-toolbar__count">
            {activeFilterCount}
          </Badge>
        {/if}
        {#if advancedOpen}
          <ChevronUp class="svadmin-filter-toolbar__chevron" aria-hidden="true" />
        {:else}
          <ChevronDown class="svadmin-filter-toolbar__chevron" aria-hidden="true" />
        {/if}
      </Button>
    {/if}
    {#if actions}
      <div class="svadmin-filter-toolbar__actions">
        {@render actions()}
      </div>
    {/if}
  </div>
  {#if mobile && (advanced || filters)}
    <Sheet.Root
      bind:open={advancedOpen}
      class="svadmin-filter-bottom-sheet inset-x-0 top-auto bottom-0 h-auto max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-lg rounded-b-none px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] [&_.svadmin-sheet-close]:min-h-11 [&_.svadmin-sheet-close]:min-w-11 [&_[data-slot=sheet-content]]:grid [&_[data-slot=sheet-content]]:gap-4"
      role="dialog"
      aria-modal="true"
      aria-label={resolvedAdvancedLabel}
      id={advancedPanelId}
      closeLabel={i18n.t('common.close')}
    >
      <Sheet.Header><Sheet.Title>{resolvedAdvancedLabel}</Sheet.Title></Sheet.Header>
      <Sheet.Content>
        {@render filters?.()}
        {@render advanced?.()}
      </Sheet.Content>
    </Sheet.Root>
  {:else if advanced && advancedOpen}
    <div id={advancedPanelId} role="region" aria-label={resolvedAdvancedLabel} class="svadmin-filter-toolbar-advanced" aria-hidden="false">
      {@render advanced()}
    </div>
  {/if}
</div>
