<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import * as Tabs from './ui/tabs/index.js';
  import type { TabsPosition, TabsSize, TabsVariant } from './ui/tabs/tabs-context.svelte.js';

  export interface EditableTabItem {
    value: string;
    label: string;
    disabled?: boolean;
    closable?: boolean;
  }

  interface Props {
    items?: EditableTabItem[];
    value?: string;
    variant?: TabsVariant;
    type?: TabsVariant;
    size?: TabsSize;
    tabPosition?: TabsPosition;
    orientation?: 'horizontal' | 'vertical';
    destroyOnHide?: boolean;
    lazyload?: boolean;
    scrollable?: boolean;
    addable?: boolean;
    addLabel?: string;
    maxItems?: number;
    draggable?: boolean;
    panel?: Snippet<[string]>;
    extra?: Snippet;
    class?: string;
    onChange?: (value: string) => void;
    onchange?: (value: string) => void;
    onadd?: () => EditableTabItem | undefined;
    onremove?: (value: string) => void;
    onitemschange?: (items: EditableTabItem[]) => void;
    onReorder?: (items: EditableTabItem[]) => void;
  }

  let {
    items = $bindable([]),
    value = $bindable(''),
    variant = 'line',
    type,
    size = 'default',
    tabPosition,
    orientation = 'horizontal',
    destroyOnHide = true,
    lazyload = false,
    scrollable = true,
    addable = true,
    addLabel = 'Add tab',
    maxItems = 20,
    draggable = false,
    panel,
    extra,
    class: className = '',
    onChange,
    onchange,
    onadd,
    onremove,
    onitemschange,
    onReorder,
  }: Props = $props();

  let sequence = $state(0);
  let draggedValue = $state<string | null>(null);

  function update(next: EditableTabItem[]) {
    items = next;
    onitemschange?.(next);
  }

  function add() {
    if (items.length >= maxItems) return;
    const created = onadd?.();
    if (created) {
      update([...items, created]);
      value = created.value;
      return;
    }
    let candidate = '';
    do {
      sequence += 1;
      candidate = `tab-${sequence}`;
    } while (items.some((item) => item.value === candidate));
    const next = { value: candidate, label: `Tab ${sequence}` };
    update([...items, next]);
    value = next.value;
  }

  function remove(item: EditableTabItem, index: number) {
    const next = items.filter((entry) => entry.value !== item.value);
    update(next);
    if (value === item.value) value = next[Math.max(0, index - 1)]?.value ?? next[0]?.value ?? '';
    onremove?.(item.value);
  }

  function reorderByDrop(targetValue: string): void {
    if (!draggable || !draggedValue || draggedValue === targetValue) return;
    const fromIndex = items.findIndex((entry) => entry.value === draggedValue);
    const toIndex = items.findIndex((entry) => entry.value === targetValue);
    if (fromIndex < 0 || toIndex < 0) return;
    const next = [...items];
    const [moved] = next.splice(fromIndex, 1);
    if (!moved) return;
    next.splice(toIndex, 0, moved);
    update(next);
    onReorder?.(next);
    draggedValue = null;
  }
</script>

<Tabs.Root
  bind:value
  type={type ?? variant}
  {size}
  {tabPosition}
  {orientation}
  {destroyOnHide}
  {lazyload}
  editable={addable}
  {onChange}
  {onchange}
  class={className}
>
  <div class="flex items-end gap-2">
    <Tabs.List
      variant={type ?? variant}
      {orientation}
      {scrollable}
      class={orientation === 'vertical' ? 'min-w-40' : ''}
    >
      {#each items as item, idx (item.value)}
        <div
          role="presentation"
          class="svadmin-editable-tabs__item inline-flex items-center gap-0.5"
          data-tab-item={item.value}
          draggable={draggable && !item.disabled}
          data-draggable={draggable ? 'true' : undefined}
          ondragstart={() => { if (draggable && !item.disabled) draggedValue = item.value; }}
          ondragover={(event) => { if (draggable && !item.disabled) event.preventDefault(); }}
          ondrop={(event) => {
            if (!draggable || item.disabled) return;
            event.preventDefault();
            reorderByDrop(item.value);
          }}
          ondragend={() => { draggedValue = null; }}
        >
          <Tabs.Trigger
            value={item.value}
            data-value={item.value}
            disabled={item.disabled ?? false}
          >
            <span>{item.label}</span>
          </Tabs.Trigger>
          {#if item.closable !== false && !item.disabled}
            <button
              type="button"
              class="svadmin-editable-tabs__close inline-flex size-4 cursor-pointer items-center justify-center rounded border-0 bg-transparent text-current transition-colors hover:bg-accent"
              aria-label={`Close ${item.label}`}
              onclick={(event) => {
                event.stopPropagation();
                remove(item, idx);
              }}
            >
              <X class="h-3 w-3" />
            </button>
          {/if}
        </div>
      {/each}
      {#if addable && items.length < maxItems}
        <button
          type="button"
          class="svadmin-editable-tabs__add inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-dashed border-border bg-transparent px-2.5 py-1 text-sv-body text-muted-foreground transition-colors hover:border-ring hover:text-foreground"
          onclick={add}
        >
          <Plus class="h-3.5 w-3.5" />
          {addLabel}
        </button>
      {/if}
    </Tabs.List>
    {#if extra}
      <div class="svadmin-editable-tabs__extra ms-auto inline-flex items-center px-2">{@render extra()}</div>
    {/if}
  </div>
  {#each items as item (item.value)}
    <Tabs.Content value={item.value}>
      {@render panel?.(item.value)}
    </Tabs.Content>
  {/each}
</Tabs.Root>
