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
    optionRender?: false | Snippet | undefined;
    onQuerySubmit?: (() => void) | undefined;
    onQueryReset?: (() => void) | undefined;
    lightFilterItems?: LightFilterItem[] | undefined;
    lightFilterValues?: Record<string, unknown> | undefined;
    onLightFilterChange?: ((next: Record<string, unknown>) => void) | undefined;
    onLightFilterReset?: (() => void) | undefined;
    extra?: Snippet | undefined;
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
    optionRender,
    onQuerySubmit,
    onQueryReset,
    lightFilterItems,
    lightFilterValues,
    onLightFilterChange,
    onLightFilterReset,
    extra,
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
    <Dialog.Content class="max-w-2xl max-h-[85vh] overflow-y-auto" data-svadmin-schema-layout="ModalForm">
      <Dialog.Header>
        <Dialog.Title>{title}</Dialog.Title>
      </Dialog.Header>
      {@render children()}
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
  <Sheet.Root bind:open onClose={() => setOpen(false)}>
    <div class="space-y-4 p-4" data-svadmin-schema-layout="DrawerForm">
      <Sheet.Title>{title}</Sheet.Title>
      {@render children()}
    </div>
  </Sheet.Root>
{:else if layoutType === 'QueryFilter'}
  <div data-svadmin-schema-layout="QueryFilter">
    <QueryFilter
      {cols}
      {defaultCollapsed}
      bind:collapsed
      {...definedOptions({ defaultColsNumber, labelWidth, optionRender, extra })}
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
