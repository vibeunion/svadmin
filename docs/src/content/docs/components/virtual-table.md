---
title: 2D VirtualTable & Async Picker
description: 2D row and horizontal column virtualization for 50 to 200+ columns, prefix-sum dynamic row heights, spreadsheet keyboard range TSV copy, and async scroll-paginated RichSelect
---

For high-density operational matrices, telemetry grids, and financial blotters with thousands of rows and dozens of wide columns, `@svadmin/ui` provides a 2D-virtualized `VirtualTable` backed by zero-Svelte windowing primitives (`@svadmin/ui/virtual-window`), paired with scroll-paginated `RichSelect` option loading.

When you need built-in `DataProvider` queries, filter toolbars, inline editing, or automatic WebMCP CRUD registration on standard column counts, use [`AutoTable`](/components/crud-pages/) (`ProTable`). Reach for `VirtualTable` when raw client-side 2D scroll throughput, variable row heights, and spreadsheet range copy are primary requirements.

## Core Capabilities

- **2D Row + Horizontal Column Virtualization (`columnVirtualization`)**: Pins `fixed: 'left'` and `fixed: 'right'` columns via sticky inline offsets while dynamically mounting only visible center columns plus `columnOverscan` spacers. A 2,000-row × 64-column grid (128,000 logical cells) mounts roughly 12–16 column headers and visible row slices in the DOM at any scroll position.
- **Dynamic Row Heights (`rowHeight`)**: Accepts `(item, index) => number` and resolves visible row slices in $O(\log N)$ time using `Float64Array` prefix-sum binary search (`computeVirtualRange`), falling back to $O(1)$ math when uniform `itemHeight` is used.
- **Spreadsheet Keyboard Navigation & TSV Copy (`cellNavigation`)**: Click any cell to anchor focus, navigate with `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` / `PageUp` / `PageDown` / `Home` / `End`, hold `Shift` to expand a rectangular `GridCellRange`, and press `Ctrl+C` / `Cmd+C` to copy clean tab-separated values (`onCellCopy`).
- **Semantic Slot Customization (`classNames` & `styles`)**: Exposes `Table` slots (`root`, `header`, `headerCell`, `viewport`, `body`, `row`, `cell`, `footer`) that merge seamlessly with [`ConfigProvider` semantic slots](/components/semantic-slots/).

## 2,000 × 64 2D Virtualized Grid Example

```svelte
<script lang="ts">
  import {
    VirtualTable,
    type GridCellRange,
    type VirtualTableColumn,
  } from '@svadmin/ui';

  // 2 left-pinned + 60 center metric columns + 2 right-pinned = 64 columns
  const columns: VirtualTableColumn[] = [
    { key: 'id', label: 'Node ID', width: '104px', fixed: 'left' },
    { key: 'cluster', label: 'Cluster', width: '148px', fixed: 'left', sortable: true },
    ...Array.from({ length: 60 }, (_, idx) => {
      const code = String(idx + 1).padStart(2, '0');
      return {
        key: `p95_${code}`,
        label: `P95 #${code} (ms)`,
        width: '118px',
        align: 'right' as const,
        sortable: idx < 8,
      };
    }),
    { key: 'health', label: 'SLO State', width: '112px', fixed: 'right', sortable: true },
    { key: 'region', label: 'Region', width: '128px', fixed: 'right' },
  ];

  const rows = Array.from({ length: 2000 }, (_, r) => {
    const degraded = r % 5 === 0;
    const record: Record<string, unknown> = {
      id: `NODE-${String(r + 1).padStart(4, '0')}`,
      cluster: r % 2 === 0 ? 'gateway-edge' : 'order-ledger',
      health: degraded ? 'DEGRADED' : 'HEALTHY',
      region: r % 3 === 0 ? 'ap-northeast-1' : 'us-east-1',
    };
    for (let c = 1; c <= 60; c += 1) {
      const code = String(c).padStart(2, '0');
      record[`p95_${code}`] = `${((r * 17 + c * 13) % 180) + (degraded ? 95 : 12)} ms`;
    }
    return record;
  });

  let selectedKeys = $state<(string | number)[]>([]);
  let sort = $state<{ key: string; direction: 'asc' | 'desc' } | undefined>(undefined);
  let lastCopiedTsv = $state('');

  function resolveRowHeight(item: Record<string, unknown>, index: number): number {
    return item['health'] === 'DEGRADED' || index % 5 === 0 ? 56 : 36;
  }

  function handleCellCopy(tsv: string, range: GridCellRange): void {
    lastCopiedTsv = tsv;
    console.info('Copied cell range:', range);
  }
</script>

<VirtualTable
  items={rows}
  {columns}
  height={420}
  overscan={3}
  selectable
  bind:selectedKeys
  bind:sort
  resizableColumns
  rowHeight={resolveRowHeight}
  columnVirtualization
  columnOverscan={2}
  cellNavigation
  onCellCopy={handleCellCopy}
  ariaLabel="64-column cluster latency telemetry grid"
/>

{#if lastCopiedTsv}
  <pre>{lastCopiedTsv}</pre>
{/if}
```

## Key `VirtualTable` Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `Record<string, unknown>[]` | `[]` | Row records keyed by `rowKey` (`'id'` by default). |
| `columns` | `VirtualTableColumn[]` | required | Column definitions (`key`, `label`, `width`, `fixed: 'left' \| 'right'`, `align`, `sortable`, `resizable`). |
| `height` | `number` | `360` | Scroll viewport height in pixels (`16..4000`). |
| `itemHeight` | `number` | `44` | Fallback uniform row height in pixels when `rowHeight` is omitted. |
| `rowHeight` | `(item, index) => number` | `undefined` | Optional per-row dynamic height resolver using $O(\log N)$ prefix-sum binary search. |
| `columnVirtualization` | `boolean` | `false` | Enables horizontal center-column windowing while preserving sticky left/right pinned columns (activates automatically when >12 center columns exist). |
| `columnOverscan` | `number` | `2` | Extra center columns mounted on each horizontal side to eliminate fast-scroll blanking. |
| `cellNavigation` | `boolean` | `false` | Enables click + arrow/Shift cell range selection and `Ctrl/Cmd+C` TSV clipboard export. |
| `onCellCopy` | `(tsv: string, range: GridCellRange) => void` | `undefined` | Invoked whenever the active range is copied as TSV. |
| `classNames` / `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Table'>>` | `undefined` | Static or `({ props })` slot overrides for `root`, `header`, `headerCell`, `viewport`, `body`, `row`, `cell`, and `footer`. |

## Headless Windowing Primitives (`@svadmin/ui/virtual-window`)

If you are building custom virtualized timelines, log viewers, or canvas grids without pulling Svelte components into headless tests or worker bundles, import directly from `@svadmin/ui/virtual-window`:

```ts
import {
  computeVirtualColumns,
  computeVirtualRange,
  formatGridRangeAsTsv,
  moveGridCellFocus,
} from '@svadmin/ui/virtual-window';

const rowWindow = computeVirtualRange({
  count: 10_000,
  scrollOffset: 1280,
  viewportSize: 400,
  defaultItemSize: 36,
  overscan: 3,
  getItemSize: (index) => (index % 10 === 0 ? 64 : 36),
});

const tsv = formatGridRangeAsTsv(rows, ['id', 'cluster', 'p95_01'], {
  anchor: { rowIndex: 0, colIndex: 0 },
  focus: { rowIndex: 2, colIndex: 2 },
});
```

## Async Scroll-Paginated `RichSelect`

When a picker backs onto large remote catalogs (hundreds or thousands of SKUs, tenants, or accounts), combine `RichSelect` virtualized option rendering with `hasMore`, `loadingMore`, and `onLoadMore` so batches load incrementally as the user scrolls near the bottom of the dropdown listbox:

```svelte
<script lang="ts">
  import { RichSelect, type RichSelectValue } from '@svadmin/ui';

  interface SkuOption {
    value: string;
    label: string;
    group: string;
    [key: string]: unknown;
  }

  let page = $state(0);
  let hasMore = $state(true);
  let loadingMore = $state(false);
  let selected = $state<(string | number)[]>(['SKU-001']);
  let options = $state<SkuOption[]>(fetchBatch(0));

  function fetchBatch(pageIndex: number): SkuOption[] {
    return Array.from({ length: 20 }, (_, i) => {
      const n = String(pageIndex * 20 + i + 1).padStart(3, '0');
      const group = i % 2 === 0 ? 'Core Cluster' : 'Edge Cache';
      return { value: `SKU-${n}`, label: `SKU-${n} · ${group}`, group };
    });
  }

  async function loadNextPage(): Promise<void> {
    if (!hasMore || loadingMore) return;
    loadingMore = true;
    const nextPage = page + 1;
    const batch = fetchBatch(nextPage);
    page = nextPage;
    options = [...options, ...batch];
    hasMore = options.length < 100;
    loadingMore = false;
  }

  function handleChange(next: RichSelectValue): void {
    if (Array.isArray(next)) {
      selected = next.map((item) => (typeof item === 'object' && item !== null ? item.value : item));
    }
  }
</script>

<RichSelect
  multiple
  showSearch
  allowClear
  maxTagCount={3}
  {options}
  value={selected}
  {hasMore}
  {loadingMore}
  onLoadMore={loadNextPage}
  onChange={handleChange}
  ariaLabel="Cloud SKU selector"
/>
```

## AutoTable 2D Column Virtualization & High-Volume Controls

`AutoTable` directly supports horizontal `columnVirtualization`, `cellNavigation` (`Shift` rectangular range selection + `Ctrl/Cmd+C` TSV export via `onCellCopy`), and `Table` semantic `classNames`/`styles`. In addition, `Transfer` and `CascaderPanel` automatically virtualize 10,000+ options via `computeVirtualRange`, and `FileUpload` provides clipboard `pasteToUpload` plus resumable & concurrent `uploadFileInChunks` (`probeUploadedChunks`, `concurrency`, `maxRetries`):

```svelte
<AutoTable
  resourceName="telemetry"
  virtual
  columnVirtualization
  columnOverscan={2}
  cellNavigation
  defaultColumnPinning={{ left: ['id'], right: ['region'] }}
  onCellCopy={(tsv, range) => console.info(tsv, range)}
/>
```
