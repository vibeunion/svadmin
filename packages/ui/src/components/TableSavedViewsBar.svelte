<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import {
    createTableSavedViewsController,
    type SavedTableViewPreset,
    type TableSavedViewsController,
  } from '../table-saved-views.js';

  interface Props {
    controller?: TableSavedViewsController | undefined;
    savedViews?: TableSavedViewsController | undefined;
    views?: readonly SavedTableViewPreset[] | undefined;
    presets?: readonly SavedTableViewPreset[] | undefined;
    activeId?: string | null | undefined;
    onSelect?: ((preset: SavedTableViewPreset) => void) | undefined;
    onApply?: ((preset: SavedTableViewPreset) => void) | undefined;
    onSave?: ((preset: SavedTableViewPreset) => void) | undefined;
    onDelete?: ((id: string) => void) | undefined;
    onSavedViewsChange?: ((views: readonly SavedTableViewPreset[]) => void) | undefined;
    class?: string | undefined;
  }

  let {
    controller,
    savedViews,
    views,
    presets,
    activeId = null,
    onSelect,
    onApply,
    onSave,
    onDelete,
    onSavedViewsChange,
    class: className = '',
  }: Props = $props();

  const internalController = $derived(
    controller
    ?? savedViews
    ?? createTableSavedViewsController({
      presets: views ?? presets ?? [],
      onSavedViewsChange: (next) => onSavedViewsChange?.(next),
    }),
  );

  let version = $state(0);
  $effect(() => {
    const instance = internalController;
    const unsubscribe = instance.subscribe(() => {
      version += 1;
    });
    return () => {
      unsubscribe();
    };
  });

  let saving = $state(false);
  let draftName = $state('');

  const effectiveViews = $derived.by(() => {
    void version;
    return internalController.getViews();
  });
  const effectiveActiveId = $derived.by(() => {
    void version;
    return activeId ?? internalController.activeId;
  });
  const customIds = $derived.by(() => {
    void version;
    const baseIds = new Set((presets ?? views ?? []).map((preset) => preset.id));
    return new Set(effectiveViews.filter((preset) => !baseIds.has(preset.id)).map((preset) => preset.id));
  });

  function selectView(preset: SavedTableViewPreset): void {
    internalController.setActive(preset.id);
    internalController.applyPreset(preset);
    onSelect?.(preset);
    onApply?.(preset);
  }

  function beginSave(): void {
    saving = true;
    draftName = '';
  }

  function commitSave(): void {
    const trimmed = draftName.trim();
    if (!trimmed) return;
    const preset = internalController.saveCurrentView(trimmed);
    if (!preset) return;
    onSave?.(preset);
    saving = false;
    draftName = '';
  }

  function deleteView(id: string): void {
    if (!internalController.deleteView(id)) return;
    onDelete?.(id);
  }
</script>

<div
  class={cn('flex flex-wrap items-center gap-1.5 rounded-md border border-border/60 bg-card px-2 py-1.5 text-xs', className)}
  data-svadmin-saved-views-bar
  role="toolbar"
  aria-label="Saved table views"
>
  <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Saved views">
    {#each effectiveViews as preset (preset.id)}
      {@const active = effectiveActiveId === preset.id}
      <div class="inline-flex items-center" data-saved-view-id={preset.id}>
        <button
          type="button"
          role="tab"
          aria-selected={active}
          data-active={active ? 'true' : 'false'}
          data-saved-view-select={preset.id}
          class={cn(
            'inline-flex h-7 items-center rounded-full border px-2.5 transition-colors',
            active
              ? 'border-primary bg-primary/10 font-medium text-primary'
              : 'border-transparent bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground',
            customIds.has(preset.id) && 'rounded-e-none',
          )}
          onclick={() => selectView(preset)}
        >
          {preset.name}
        </button>
        {#if customIds.has(preset.id)}
          <button
            type="button"
            aria-label={`Delete view ${preset.name}`}
            title={`Delete view ${preset.name}`}
            data-delete-view={preset.id}
            class="inline-flex h-7 w-6 items-center justify-center rounded-e-full border border-s-0 border-transparent bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-destructive"
            onclick={() => deleteView(preset.id)}
          >
            <X class="h-3 w-3" aria-hidden="true" />
          </button>
        {/if}
      </div>
    {/each}
  </div>

  {#if saving}
    <form
      class="inline-flex items-center gap-1"
      onsubmit={(event) => {
        event.preventDefault();
        commitSave();
      }}
    >
      <input
        type="text"
        bind:value={draftName}
        aria-label="Saved view name"
        placeholder="View name"
        data-saved-view-name-input
        class="h-7 w-32 rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      />
      <button
        type="submit"
        data-saved-view-confirm
        disabled={!draftName.trim()}
        class="inline-flex h-7 items-center rounded-md border border-primary bg-primary px-2 text-xs font-medium text-primary-foreground disabled:opacity-50"
      >
        Save
      </button>
      <button
        type="button"
        onclick={() => { saving = false; draftName = ''; }}
        class="inline-flex h-7 items-center rounded-md border border-border px-2 text-xs text-muted-foreground hover:text-foreground"
      >
        Cancel
      </button>
    </form>
  {:else}
    <button
      type="button"
      data-saved-view-add
      class="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-border px-2.5 text-muted-foreground hover:border-primary hover:text-primary"
      onclick={beginSave}
    >
      <Plus class="h-3 w-3" aria-hidden="true" />
      + Save Current View
    </button>
  {/if}
</div>
