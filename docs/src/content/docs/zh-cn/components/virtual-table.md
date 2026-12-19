---
title: 二维超宽列 VirtualTable 与异步分页选择器
description: 支持 50~200+ 超宽列横向虚拟化、前缀和二分动态行高、Shift 矩阵选区 TSV 复制与 RichSelect 触底异步分页加载
---

面向数千行 × 数十至数百列的高密度运维遥测矩阵、量化监控台账与批量对账视图，`@svadmin/ui` 提供了支持**二维（行 + 列）虚拟滚动**的 `VirtualTable`（底层由零 Svelte 依赖的 `@svadmin/ui/virtual-window` 驱动），以及支持触底滚动异步分页的 `RichSelect`。

若业务场景需要自动接入 `DataProvider` 分页请求、查询工具栏、行内编辑与自动注册 WebMCP 页面工具，优先使用 [`AutoTable`](/zh-cn/components/crud-pages/)（`ProTable`）；当核心诉求为浏览器端超宽列双向虚拟化吞吐、不等高动态行高与电子表格式区域复制时，直接选用 `VirtualTable`。

## 核心特性

- **二维（行 + 横向列）同时虚拟化（`columnVirtualization`）**：`fixed: 'left'` 与 `fixed: 'right'` 冻结列保持 Sticky 固定，中间超宽滚动列按视口横向偏移量动态挂载并自动计算左右占位宽度（`leftSpacerPx` / `rightSpacerPx`）。在 2,000 行 × 64 列（128,000 个逻辑单元格）场景下，DOM 任意时刻仅挂载约 12~16 个可见列头与当前视口行切片。
- **前缀和二分动态行高（`rowHeight`）**：传入 `(item, index) => number` 时，底层使用 `Float64Array` 前缀和与 $O(\log N)$ 二分查找定位首尾可见行；未传入时自动退化为 $O(1)$ 等高算术计算。
- **电子表格式键盘漫游与 TSV 复制（`cellNavigation`）**：点击任意单元格锚定焦点，支持 `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` / `PageUp` / `PageDown` / `Home` / `End` 移动焦点，按住 `Shift` 扩展矩形选区（`GridCellRange`），按 `Ctrl+C` / `Cmd+C` 一键复制为可直接粘贴至电子表格的制表符分隔（TSV）文本（`onCellCopy`）。
- **语义化 DOM 槽位穿透（`classNames` & `styles`）**：完整暴露 `Table` 语义槽位（`root`、`header`、`headerCell`、`viewport`、`body`、`row`、`cell`、`footer`），可与 [`ConfigProvider` 语义槽位](/zh-cn/components/semantic-slots/)无缝叠加。

## 2,000 行 × 64 列二维虚拟化示例

```svelte
<script lang="ts">
  import {
    VirtualTable,
    type GridCellRange,
    type VirtualTableColumn,
  } from '@svadmin/ui';

  // 左冻结 2 列 + 中间 60 个延迟指标列 + 右冻结 2 列 = 64 列
  const columns: VirtualTableColumn[] = [
    { key: 'id', label: '节点 ID', width: '104px', fixed: 'left' },
    { key: 'cluster', label: '所属集群', width: '148px', fixed: 'left', sortable: true },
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
    { key: 'health', label: 'SLO 状态', width: '112px', fixed: 'right', sortable: true },
    { key: 'region', label: '可用区', width: '128px', fixed: 'right' },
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
    console.info('已复制单元格选区:', range);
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
  ariaLabel="64 列节点延迟遥测矩阵"
/>

{#if lastCopiedTsv}
  <pre>{lastCopiedTsv}</pre>
{/if}
```

## `VirtualTable` 关键属性说明

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `items` | `Record<string, unknown>[]` | `[]` | 行记录数组，默认以 `rowKey`（`'id'`）作为唯一键。 |
| `columns` | `VirtualTableColumn[]` | 必填 | 列定义（支持 `key`、`label`、`width`、`fixed: 'left' \| 'right'`、`align`、`sortable`、`resizable`）。 |
| `height` | `number` | `360` | 虚拟滚动视口像素高度（有效范围 `16..4000`）。 |
| `itemHeight` | `number` | `44` | 未提供 `rowHeight` 时的固定单行像素高度。 |
| `rowHeight` | `(item, index) => number` | `undefined` | 可选动态行高计算函数，启用后走前缀和 $O(\log N)$ 二分定位。 |
| `columnVirtualization` | `boolean` | `false` | 开启中间列横向窗口虚拟化，同时保持左右 `fixed` 冻结列常驻（中间列超过 12 列时生效）。 |
| `columnOverscan` | `number` | `2` | 横向视口左右两侧额外预挂载的缓冲列数，消除快速横滑白屏。 |
| `cellNavigation` | `boolean` | `false` | 开启点击聚焦、方向键 / `Shift` 框选与 `Ctrl/Cmd+C` TSV 剪贴板导出。 |
| `onCellCopy` | `(tsv: string, range: GridCellRange) => void` | `undefined` | 用户复制选区时触发，返回格式化后的 TSV 文本与起止行列坐标。 |
| `classNames` / `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Table'>>` | `undefined` | 支持静态对象或 `({ props })` 动态函数定制 `root`、`header`、`headerCell`、`viewport`、`body`、`row`、`cell`、`footer` 槽位。 |

## 无头虚拟窗口原语（`@svadmin/ui/virtual-window`）

若需在自定义日志查看器、时间轴或纯 TypeScript 单测中复用虚拟化算法而无需引入 Svelte 组件，可直接从无头子路径 `@svadmin/ui/virtual-window` 按需导入（Gzip 体积与 `semantic-anatomy` 合计小于 12 KB）：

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

## `RichSelect` 触底滚动异步分页

当下拉选择器对接远端海量字典（如成千上万条商品 SKU、租户或科目编码）时，可在 `RichSelect` 内置列表虚拟化的基础上配合 `hasMore`、`loadingMore` 与 `onLoadMore`，在用户滚动下拉面板接近底部（默认阈值 32px）时自动拉取下一页：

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
      const group = i % 2 === 0 ? '核心集群' : '边缘缓存';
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
  ariaLabel="云端集群 SKU 选择器"
/>
```

## AutoTable 二维列虚拟化与高吞吐大体积控件

`AutoTable` 原生集成了水平 `columnVirtualization`（保留左右固定列与选择/操作列常驻）、电子表格式 `cellNavigation`（方向键焦点漫游、`Shift` 矩形框选与 `Ctrl/Cmd+C` TSV 复制 `onCellCopy`）以及 `Table` 语义槽位 `classNames`/`styles`。同时，`Transfer` 与 `CascaderPanel` 支持万级节点虚拟滚动，`FileUpload` 支持剪贴板粘贴上传 `pasteToUpload` 及可断点探测与受控并发的 `uploadFileInChunks`（`probeUploadedChunks`、`concurrency`、`maxRetries`）：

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
