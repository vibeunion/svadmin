<script lang="ts">
  import type { Snippet } from 'svelte';
  import * as Dialog from './ui/dialog/index.js';
  import * as Sheet from './ui/sheet/index.js';
  import * as Popover from './ui/popover/index.js';
  import { Button } from './ui/button/index.js';
  import { SlidersHorizontal } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { componentText } from './component-messages.js';
  import type { SchemaFormLayoutType } from './auto-form-values.js';

  interface Props {
    layoutType?: SchemaFormLayoutType;
    open?: boolean;
    title?: string;
    triggerText?: string;
    trigger?: Snippet<[{ open: () => void }]>;
    onopenchange?: (open: boolean) => void;
    children: Snippet;
  }

  let {
    layoutType = 'Form',
    open = $bindable(false),
    title = 'Form',
    triggerText = 'Open Form',
    trigger,
    onopenchange,
    children,
  }: Props = $props();

  const i18n = useTranslation();
  let filterExpanded = $state(false);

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
  <div
    data-svadmin-schema-layout="QueryFilter"
    data-expanded={filterExpanded ? 'true' : 'false'}
    class="svadmin-query-filter rounded-md border border-border bg-card p-3 space-y-3"
  >
    <div class="flex items-center justify-between gap-2">
      {#if title}
        <span class="text-xs font-medium text-muted-foreground">{title}</span>
      {/if}
      <button
        type="button"
        class="ml-auto inline-flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer"
        onclick={() => { filterExpanded = !filterExpanded; }}
      >
        {filterExpanded ? componentText(i18n, i18n.locale, 'queryFilter.collapse') : componentText(i18n, i18n.locale, 'queryFilter.expand')}
      </button>
    </div>
    <div class="svadmin-schema-query-filter-body">
      {@render children()}
    </div>
  </div>
{:else if layoutType === 'LightFilter'}
  <div data-svadmin-schema-layout="LightFilter" class="inline-flex items-center gap-2">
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
  </div>
{:else}
  <div data-svadmin-schema-layout={layoutType} class="contents">
    {@render children()}
  </div>
{/if}
