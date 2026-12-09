<script lang="ts">
  import type { Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import * as Dialog from './ui/dialog/index.js';
  import * as Sheet from './ui/sheet/index.js';
  import * as Popover from './ui/popover/index.js';
  import { Button } from './ui/button/index.js';
  import { SlidersHorizontal } from '@lucide/svelte';
  import QueryFilter from './QueryFilter.svelte';
  import LightFilter from './LightFilter.svelte';
  import type { LightFilterItem } from './light-filter-types.js';
  import type { SchemaFormLayoutType } from './auto-form-values.js';

  interface Props {
    layoutType?: SchemaFormLayoutType | undefined;
    open?: boolean | undefined;
    title?: string | undefined;
    triggerText?: string | undefined;
    trigger?: Snippet<[{ open: () => void }]> | undefined;
    onopenchange?: ((open: boolean) => void) | undefined;
    cols?: 1 | 2 | 3 | 4 | undefined;
    defaultCollapsed?: boolean | undefined;
    collapsed?: boolean | undefined;
    defaultColsNumber?: number | undefined;
    labelWidth?: number | string | undefined;
    loading?: boolean | undefined;
    searchText?: string | undefined;
    resetText?: string | undefined;
    showResetButton?: boolean | undefined;
    optionRender?: false | Snippet | undefined;
    onQuerySubmit?: (() => void) | undefined;
    onQueryReset?: (() => void) | undefined;
    lightFilterItems?: LightFilterItem[] | undefined;
    lightFilterValues?: Record<string, unknown> | undefined;
    onLightFilterChange?: ((next: Record<string, unknown>) => void) | undefined;
    onLightFilterReset?: (() => void) | undefined;
    extra?: Snippet | undefined;
    overlayFooter?: Snippet | undefined;
    children: Snippet;
  }

  let {
    layoutType = 'Form',
    open = $bindable(false),
    title = 'Form',
    triggerText = 'Open Form',
    trigger,
    onopenchange,
    cols = 3,
    defaultCollapsed = true,
    collapsed = $bindable(),
    defaultColsNumber,
    labelWidth,
    loading = false,
    searchText,
    resetText,
    showResetButton,
    optionRender,
    onQuerySubmit,
    onQueryReset,
    lightFilterItems,
    lightFilterValues,
    onLightFilterChange,
    onLightFilterReset,
    extra,
    overlayFooter,
    children,
  }: Props = $props();

  function setOpen(next: boolean): void {
    open = next;
    onopenchange?.(next);
  }
</script>

{#if layoutType === 'ModalForm'}
  {#if trigger}
    {@render trigger({ open: () => setOpen(true) })}
  {:else}
    <Button type="button" variant="outline" size="sm" onclick={() => setOpen(true)} data-svadmin-schema-form-trigger>
      {triggerText}
    </Button>
  {/if}
  <Dialog.Root bind:open onOpenChange={setOpen}>
    <Dialog.Content class="flex flex-col max-w-2xl max-h-[85vh] overflow-hidden p-0 gap-0" data-svadmin-schema-layout="ModalForm">
      <Dialog.Header class="px-6 py-4 border-b border-border/60 shrink-0">
        <Dialog.Title>{title}</Dialog.Title>
      </Dialog.Header>
      <div class="flex-1 overflow-y-auto px-6 py-4">
        {@render children()}
      </div>
      {#if overlayFooter}
        <Dialog.Footer class="px-6 py-3 border-t border-border/60 shrink-0 gap-2">
          {@render overlayFooter()}
        </Dialog.Footer>
      {/if}
    </Dialog.Content>
  </Dialog.Root>
{:else if layoutType === 'DrawerForm'}
  {#if trigger}
    {@render trigger({ open: () => setOpen(true) })}
  {:else}
    <Button type="button" variant="outline" size="sm" onclick={() => setOpen(true)} data-svadmin-schema-form-trigger>
      {triggerText}
    </Button>
  {/if}
  <Sheet.Root bind:open onClose={() => setOpen(false)} class="sm:max-w-lg w-full p-0 overflow-hidden">
    <Sheet.Content class="flex flex-col h-full gap-0 p-0" data-svadmin-schema-layout="DrawerForm">
      <Sheet.Header class="px-6 py-4 border-b border-border/60 shrink-0">
        <Sheet.Title>{title}</Sheet.Title>
      </Sheet.Header>
      <div class="flex-1 overflow-y-auto px-6 py-4">
        {@render children()}
      </div>
      {#if overlayFooter}
        <Sheet.Footer class="px-6 py-3 border-t border-border/60 flex flex-row items-center justify-end gap-2 bg-muted/20 shrink-0">
          {@render overlayFooter()}
        </Sheet.Footer>
      {/if}
    </Sheet.Content>
  </Sheet.Root>
{:else if layoutType === 'QueryFilter'}
  <div data-svadmin-schema-layout="QueryFilter">
    <QueryFilter
      {cols}
      {defaultCollapsed}
      bind:collapsed
      {...definedOptions({ defaultColsNumber, labelWidth, searchText, resetText, showResetButton, optionRender, extra })}
      {loading}
      onsubmit={() => onQuerySubmit?.()}
      onreset={() => onQueryReset?.()}
    >
      {@render children()}
    </QueryFilter>
  </div>
{:else if layoutType === 'LightFilter'}
  <div data-svadmin-schema-layout="LightFilter" class="flex flex-wrap items-center gap-2">
    {#if lightFilterItems && lightFilterItems.length > 0}
      <LightFilter
        items={lightFilterItems}
        values={lightFilterValues ?? {}}
        onchange={(next) => onLightFilterChange?.(next)}
        onreset={() => onLightFilterReset?.()}
        {...definedOptions({ extra })}
      />
    {:else}
      <Popover.Root bind:open onOpenChange={setOpen}>
        <Popover.Trigger>
          {#snippet child({ props })}
            {#if trigger}
              {@render trigger({ open: () => setOpen(true) })}
            {:else}
              <Button {...props} type="button" variant="outline" size="sm" class="rounded-full gap-1.5" data-svadmin-schema-form-trigger>
                <SlidersHorizontal class="size-3.5" />
                <span>{triggerText === 'Open Form' ? title : triggerText}</span>
              </Button>
            {/if}
          {/snippet}
        </Popover.Trigger>
        <Popover.Content align="start" class="w-80 p-3">
          {@render children()}
        </Popover.Content>
      </Popover.Root>
    {/if}
  </div>
{:else}
  <div data-svadmin-schema-layout={layoutType} class="contents">
    {@render children()}
  </div>
{/if}
