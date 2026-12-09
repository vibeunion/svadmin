<script lang="ts" generics="T extends Record<string, unknown> = Record<string, unknown>">
  import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
  import { Checkbox } from './ui/checkbox/index.js';
  import PopupPortal from './ui/popup-portal.svelte';
  import type { DataTableColumn, DataTableLocale } from './data-table-helpers.js';

  interface Props {
    col: DataTableColumn<T>;
    colKey: string;
    anchorEl: HTMLElement | null;
    activeFilterVals: (string | number | boolean)[];
    locale?: DataTableLocale | undefined;
    resetLabel: string;
    confirmLabel: string;
    onSetFilterKeys: (colKey: string, keys: (string | number | boolean)[]) => void;
    onToggleFilterValue: (colKey: string, val: string | number | boolean, multiple: boolean) => void;
    onResetFilter: (colKey: string) => void;
    onClose: () => void;
  }

  let {
    col,
    colKey,
    anchorEl,
    activeFilterVals,
    locale,
    resetLabel,
    confirmLabel,
    onSetFilterKeys,
    onToggleFilterValue,
    onResetFilter,
    onClose,
  }: Props = $props();

  let popupEl = $state<HTMLElement | null>(null);
  let coords = $state<{ top: number; left: number }>({ top: 0, left: 0 });

  $effect(() => {
    const anchor = anchorEl;
    const floating = popupEl;
    if (!anchor || !floating || typeof window === 'undefined') return;
    let active = true;
    const update = async () => {
      const res = await computePosition(anchor, floating, {
        placement: 'bottom-end',
        strategy: 'fixed',
        middleware: [offset(4), flip({ padding: 8 }), shift({ padding: 8 })],
      });
      if (!active) return;
      coords = { top: res.y, left: res.x };
    };
    const stopAuto = autoUpdate(anchor, floating, () => { void update(); });
    const onPointerDown = (event: PointerEvent) => {
      const t = event.target as Node | null;
      if (t && (anchor.contains(t) || floating.contains(t))) return;
      onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      active = false;
      stopAuto();
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  });
</script>

<PopupPortal kind="popover" anchor={anchorEl}>
  <div
    bind:this={popupEl}
    data-svadmin-table-filter-dropdown={colKey}
    role="dialog"
    aria-label={`Filter ${col.title ?? colKey}`}
    style={`position:fixed;top:${coords.top}px;left:${coords.left}px;z-index:var(--svadmin-z-index-popup, 1050);`}
    class="min-w-36 rounded-md border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
  >
    {#if col.filterDropdown}
      {@render col.filterDropdown({
        column: col,
        selectedKeys: activeFilterVals,
        setSelectedKeys: (keys) => onSetFilterKeys(colKey, keys),
        confirm: onClose,
        clearFilters: () => onResetFilter(colKey),
        close: onClose,
      })}
    {:else if col.filters}
      <div class="max-h-48 overflow-y-auto space-y-1">
        {#each col.filters as opt (String(opt.value))}
          {@const checked = activeFilterVals.includes(opt.value)}
          <label class="flex items-center gap-2 rounded-sm px-2 py-1 text-xs hover:bg-muted cursor-pointer">
            <Checkbox {checked} onCheckedChange={() => onToggleFilterValue(colKey, opt.value, col.filterMultiple !== false)} />
            <span>{opt.text}</span>
          </label>
        {/each}
      </div>
      <div class="mt-1.5 flex items-center justify-between border-t border-border pt-1.5 text-xs">
        <button type="button" class="text-muted-foreground hover:text-foreground cursor-pointer" onclick={() => onResetFilter(colKey)}>
          {locale?.filterReset ?? resetLabel}
        </button>
        <button type="button" class="font-medium text-primary cursor-pointer" onclick={onClose}>
          {locale?.filterConfirm ?? confirmLabel}
        </button>
      </div>
    {/if}
  </div>
</PopupPortal>
