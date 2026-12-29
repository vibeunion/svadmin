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

<div class={cn('svadmin-filter-toolbar min-w-0 [--svadmin-filter-control-height:var(--svadmin-control-h)] [--svadmin-filter-control-font:var(--svadmin-text-body)] [&_details[data-svadmin-filter]>summary]:flex [&_details[data-svadmin-filter]>summary]:cursor-pointer [&_details[data-svadmin-filter]>summary]:items-center [&_details[data-svadmin-filter]>summary]:gap-sv-2 [&_details[data-svadmin-filter]>summary:focus-visible]:outline-offset-[var(--svadmin-focus-offset)]', className)} data-svadmin-filter-toolbar data-advanced-open={advanced && advancedOpen ? 'true' : 'false'}>
  <div class="flex min-w-0 flex-col gap-sv-2 sm:flex-row sm:flex-wrap sm:items-center">
    {#if showSearch}
      <div class="svadmin-filter-toolbar__search relative min-w-0 sm:flex-[1_1_var(--svadmin-chrome-basis)]">
        <Search class="svadmin-filter-toolbar__search-icon pointer-events-none absolute top-1/2 start-[var(--svadmin-space-3)] size-sv-4 -translate-y-1/2 text-muted-foreground min-w-0" aria-hidden="true" />
        <Input
          bind:value={query}
          bind:ref={searchInput}
          type="search"
          placeholder={resolvedPlaceholder}
          class="svadmin-filter-toolbar__input min-w-0 h-[var(--svadmin-filter-control-height)] px-[calc(var(--svadmin-space-5)+var(--svadmin-space-3))] text-[length:var(--svadmin-filter-control-font)] leading-[var(--svadmin-leading-tight)]"
          aria-label={resolvedPlaceholder}
        />
        {#if query}
          <Button
            variant="ghost"
            size="icon-xs"
            class="svadmin-filter-toolbar__clear min-w-0 absolute inset-y-0 end-[var(--svadmin-space-1)] my-auto"
            aria-label={resolvedClearLabel}
            title={resolvedClearLabel}
            onclick={clearSearch}
          >
            <X class="size-[var(--svadmin-space-3)]" aria-hidden="true" />
          </Button>
        {/if}
      </div>
    {/if}
    {#if filters && !mobile}
      <div class="flex min-w-0 flex-wrap items-center gap-sv-2">
        {@render filters()}
      </div>
    {/if}
    {#if advanced || (mobile && filters)}
      <Button
        variant={advancedOpen ? 'secondary' : 'outline'}
        size="default"
        class="h-[var(--svadmin-filter-control-height)] max-w-full shrink-0 gap-sv-2 whitespace-normal text-[length:var(--svadmin-filter-control-font)] [overflow-wrap:anywhere]"
        onclick={() => advancedOpen = !advancedOpen}
        aria-expanded={advancedOpen}
        aria-controls={advancedPanelId}
      >
        <SlidersHorizontal class="size-[var(--svadmin-space-3)]" aria-hidden="true" />
        <span>{resolvedAdvancedLabel}</span>
        {#if activeFilterCount > 0}
          <Badge
            variant="secondary"
            class="ms-sv-1 h-[var(--svadmin-space-4)] min-h-[var(--svadmin-space-4)] min-w-[var(--svadmin-space-4)] px-sv-1 py-0 text-sv-caption leading-none font-semibold tabular-nums"
          >
            {activeFilterCount}
          </Badge>
        {/if}
        {#if advancedOpen}
          <ChevronUp class="ms-sv-1 size-[var(--svadmin-space-3)] text-muted-foreground" aria-hidden="true" />
        {:else}
          <ChevronDown class="ms-sv-1 size-[var(--svadmin-space-3)] text-muted-foreground" aria-hidden="true" />
        {/if}
      </Button>
    {/if}
    {#if actions}
      <div class="flex min-w-0 flex-wrap items-center gap-sv-2">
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
    <div id={advancedPanelId} role="region" aria-label={resolvedAdvancedLabel} class="svadmin-filter-toolbar-advanced [&[hidden]]:hidden hidden:[display:none] mt-sv-2 min-w-0 rounded-lg border border-border bg-muted p-sv-3 [overflow-wrap:anywhere] supports-[color:color-mix(in_lab,red,red)]:border-[color-mix(in_oklch,var(--border)_60%,transparent)] supports-[color:color-mix(in_lab,red,red)]:bg-[color-mix(in_oklch,var(--muted)_20%,transparent)]" aria-hidden="false">
      {@render advanced()}
    </div>
  {/if}
</div>
