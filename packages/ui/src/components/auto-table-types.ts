import type { Snippet } from 'svelte';
import type {
  BaseRecord,
  CrudOperator,
  FieldDefinition,
  Sort,
  TaskProvider,
} from '@svadmin/core';
import type { ExportFormat } from '@svadmin/core';
import type { ResourceRendering } from '../rendering/index.js';
import type { FormRule } from './form-context.svelte.js';
import type { AutoTableGridState } from './auto-table-grid.js';
import type { ListStateSnapshot } from './list-state.svelte.js';
import type { BatchSelection } from './table-contract.js';
import type {
  AutoTableRequestFn,
  AutoTableSummaryColumn,
} from './auto-table-request.js';
import type {
  SavedListViewColumnPinning,
  SavedListViewProvider,
} from './saved-list-views.js';
import type { DetailWorkspaceSectionsConfig } from './detail-workspace.js';
import type {
  AutoTableActionRef,
  AutoTableCellSpanContext,
  AutoTableCellSpanResult,
  AutoTableColumnGroup,
  AutoTableEditableConfig,
  AutoTableToolbarTab,
} from './auto-table-enhancements.js';
import type { AutoRowSpanOptions } from '../table-row-span-grouping.js';
import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';
import type { GridCellRange } from '../virtual-window.js';
import type { SavedTableViewPreset } from '../table-saved-views.js';
export interface ColumnHeaderFilterDropdownContext {
  field: FieldDefinition;
  value: unknown;
  operator: CrudOperator;
  setValue: (next: unknown) => void;
  setOperator: (next: CrudOperator) => void;
  apply: (op?: CrudOperator, val?: unknown) => void;
  clear: () => void;
  close: () => void;
}

export interface AutoTableEditableRowForm {
  getFieldValue: (field: string) => unknown;
  setFieldValue: (field: string, value: unknown) => void;
  setFieldsValue: (values: Record<string, unknown>) => void;
  getFieldsValue: () => Record<string, unknown>;
}

export interface AutoTableColumnField extends FieldDefinition {
  valueType?: FieldDefinition['type'] | undefined;
  editable?: boolean | ((text: unknown, record: Record<string, unknown>, index: number) => boolean) | undefined;
  fieldProps?: Record<string, unknown> | ((form: AutoTableEditableRowForm | undefined, config: { rowKey?: string | number | undefined; rowIndex?: number | undefined; entity?: Record<string, unknown> | undefined }) => Record<string, unknown>) | undefined;
  formItemProps?: Record<string, unknown> | ((form: AutoTableEditableRowForm | undefined, config: { rowKey?: string | number | undefined; rowIndex?: number | undefined; entity?: Record<string, unknown> | undefined }) => Record<string, unknown>) | undefined;
  renderFormItem?: Snippet<[{ field: AutoTableColumnField; record: Record<string, unknown>; value: unknown; onchange: (next: unknown) => void }]> | undefined;
  order?: number | undefined;
  hideInDescriptions?: boolean | undefined;
  initialValue?: unknown | undefined;
  pattern?: RegExp | string | undefined;
  rules?: FormRule[] | undefined;
  disable?: boolean | { checkbox?: boolean; icon?: boolean } | undefined;
  /** 该列空值（null/undefined/空字符串）的占位文本，优先于表格级 `columnEmptyText`；设为 `false` 关闭占位。 */
  emptyText?: string | false | undefined;
  /** 表头枚举筛选是否开启关键词搜索 */
  filterSearch?: boolean | undefined;
  /** 表头自定义筛选下拉渲染插槽 */
  filterDropdown?: Snippet<[ColumnHeaderFilterDropdownContext]> | undefined;
  /** 导出时自定义单元格格式化回调（优先于 valueEnum / options 默认映射）。 */
  exportFormatter?: ((value: unknown, record: Record<string, unknown>, rowIndex: number) => string | number | boolean | null) | undefined;
  /** 是否允许该列拖拽调整宽度（默认跟随表格级 resizableColumns）。 */
  resizable?: boolean | undefined;
  /** 该列最小宽度（px）。 */
  minWidth?: number | undefined;
  /** 该列最大宽度（px）。 */
  maxWidth?: number | undefined;
}

export interface AutoTableFormRef {
  submit: () => void;
  reset: () => void;
  getFieldsValue: () => Record<string, string>;
  setFieldsValue: (values: Record<string, string>) => void;
  setFieldValue: (field: string, value: string) => void;
}

export interface AutoTableSearchConfig {
  span?: number | undefined;
  defaultCollapsed?: boolean | undefined;
  defaultColsNumber?: number | undefined;
  labelWidth?: number | string | undefined;
  layout?: 'vertical' | 'horizontal' | undefined;
  filterType?: 'query' | 'light' | undefined;
  transform?: ((values: Record<string, unknown>) => Record<string, unknown>) | undefined;
  beforeSearchSubmit?: ((params: Record<string, unknown>) => Record<string, unknown>) | undefined;
  optionRender?: false | Snippet | undefined;
  collapseRender?: Snippet<[{ collapsed: boolean; toggle: () => void }]> | undefined;
  live?: boolean | undefined;
}

export interface AutoTableColumnStateValue {
  show?: boolean | undefined;
  fixed?: 'left' | 'right' | undefined;
  order?: number | undefined;
  width?: number | undefined;
  disable?: boolean | { checkbox?: boolean; icon?: boolean } | undefined;
}

export interface AutoTablePaginationConfig {
  type?: 'offset' | 'cursor' | undefined;
  nextCursor?: string | null | undefined;
  hasPreviousCursor?: boolean | undefined;
  onNextCursor?: (() => void) | undefined;
  onPreviousCursor?: (() => void) | undefined;
  current?: number | undefined;
  pageSize?: number | undefined;
  defaultCurrent?: number | undefined;
  defaultPageSize?: number | undefined;
  pageSizeOptions?: Array<number | string> | undefined;
  showSizeChanger?: boolean | undefined;
  showQuickJumper?: boolean | undefined;
  simple?: boolean | undefined;
  hideOnSinglePage?: boolean | undefined;
  showTotal?: ((total: number, range: [number, number]) => string) | false | undefined;
  position?:
    | Array<'topLeft' | 'topCenter' | 'topRight' | 'bottomLeft' | 'bottomCenter' | 'bottomRight'>
    | 'top'
    | 'bottom'
    | 'both'
    | undefined;
}

export interface AutoTableColumnsStateConfig {
  value?: Record<string, AutoTableColumnStateValue> | undefined;
  defaultValue?: Record<string, AutoTableColumnStateValue> | undefined;
  onChange?: ((map: Record<string, AutoTableColumnStateValue>) => void) | undefined;
  persistenceKey?: string | undefined;
  persistenceType?: 'localStorage' | 'sessionStorage' | undefined;
}

export interface AutoTableToolbarConfig {
  title?: string | Snippet | undefined;
  subTitle?: string | Snippet | undefined;
  tooltip?: string | undefined;
  search?: boolean | { placeholder?: string | undefined; onSearch?: ((value: string) => void) | undefined } | undefined;
  filter?: Snippet | undefined;
  tabs?: {
    activeKey?: string | undefined;
    items?: readonly AutoTableToolbarTab[] | undefined;
    onChange?: ((key: string) => void) | undefined;
  } | undefined;
  actions?: Snippet | readonly Snippet[] | undefined;
  menu?: {
    type?: 'dropdown' | 'tab' | 'inline' | undefined;
    activeKey?: string | undefined;
    items?: Array<{ key: string; label: string }> | undefined;
    onChange?: ((key: string) => void) | undefined;
  } | undefined;
  multipleLine?: boolean | undefined;
  settings?: Array<'refresh' | 'density' | 'columnSetting' | 'fullscreen'> | undefined;
}

export interface AutoTableProps {
  resourceName?: string;
  /** 动态主键字段名，默认读取 resource.primaryKey ?? 'id'。 */
  primaryKey?: string | undefined;
  /** Ant ProTable 兼容别名：动态主键字段名。 */
  rowKey?: string | undefined;
  /** 独立传入列定义与数据源时使用，不依赖资源注册。 */
  fieldDefs?: AutoTableColumnField[] | undefined;
  /** 独立本地静态数据源（未传 request 时生效）。 */
  dataSource?: Record<string, unknown>[] | undefined;
  /** 独立异步请求回调，优先级高于内置 DataProvider `useList`。 */
  request?: AutoTableRequestFn | undefined;
  /** request 加载完成回调。 */
  onLoad?: ((dataSource: Record<string, unknown>[]) => void) | undefined;
  /** request 失败或 success === false 时回调。 */
  onRequestError?: ((error: Error) => void) | undefined;
  /** 对 request / dataSource 获取的数据数组做后处理转换。 */
  postData?: ((data: Record<string, unknown>[]) => Record<string, unknown>[]) | undefined;
  /** 嵌入仪表盘的多个表格应关闭 URL 同步，避免互相覆盖筛选与分页。 */
  syncWithLocation?: boolean;
  rendering?: ResourceRendering | undefined;
  /** 可选主体渲染器：不替换资源、权限、工具栏和持久化逻辑。 */
  gridBody?: Snippet<[AutoTableGridState]>;
  selectable?: boolean;
  /** 仅在业务回调支持按查询执行服务端命令时启用。 */
  allowSelectAllMatching?: boolean;
  /** 表格密度：compact / default / comfortable。 */
  density?: 'compact' | 'default' | 'comfortable';
  showHeader?: boolean;
  title?: string;
  showFilterTags?: boolean;
  /** @deprecated Retained for compatibility; use the shared appearance baseline. */
  showDensitySwitcher?: boolean;
  showRefresh?: boolean;
  /** Show the enterprise-style fullscreen toggle for the table region. */
  showFullscreen?: boolean;
  /** Custom header actions (right side) */
  headerActions?: Snippet;
  /** Custom cell renderers by field key */
  columns?: Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>>;
  /** Global fallback cell renderer */
  defaultCellRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>;
  /** Custom row actions (edit/delete column) */
  rowActions?: Snippet<[{ record: Record<string, unknown>; id: string | number }]>;
  /** Custom empty state */
  emptyState?: Snippet;
  /** Expandable row content */
  expandedRowRender?: Snippet<[{ record: Record<string, unknown> }]>;
  /** 受控展开行 ID；提供后内部展开状态只读。 */
  expandedRowKeys?: (string | number)[];
  /** 非受控模式下的初始展开行 ID。 */
  defaultExpandedRowKeys?: (string | number)[];
  /** 是否在展开列表头展示全部展开/收起按钮。 */
  showExpandAll?: boolean | undefined;
  /** 全部展开/收起动作回调。 */
  onExpandAll?: ((expanded: boolean, expandedRecords: Record<string, unknown>[]) => void) | undefined;
  /** 展开状态变化回调，参数为记录 ID。 */
  onExpandedRowsChange?: (keys: (string | number)[]) => void;
  /** Externally controlled pagination or pagination config */
  pagination?: false | AutoTablePaginationConfig | undefined;
  /** Externally controlled sorters */
  sorters?: Sort[];
  /** 初次挂载时恢复的查询快照；优先级低于受控分页/排序和已启用的 URL 状态。 */
  initialListState?: ListStateSnapshot | undefined;
  /** 查询快照变化回调；搜索在 debounce 应用后才触发。 */
  onListStateChange?: ((state: ListStateSnapshot) => void) | undefined;
  /** 批量操作必须按 selection.scope 区分明确 ID 与全部查询结果。 */
  batchActions?: Snippet<[{ selectedIds: (string | number)[]; selection: BatchSelection }]>;
  /** Summary row rendered at table footer */
  summary?: Snippet<[{ data: BaseRecord[]; total: number; visibleColumnsCount: number }]>;
  /** 声明式汇总列定义（未传 summary snippet 时生效）。 */
  summaryColumns?: readonly AutoTableSummaryColumn[] | undefined;
  /** 汇总行吸顶/吸底固定策略（`true` 等同 `'bottom'`）。 */
  summaryFixed?: boolean | 'top' | 'bottom' | undefined;
  /** 服务端全量汇总行数据（key 为列 id，与当前页小计同时渲染为双行汇总）。 */
  serverSummaryRow?: Readonly<Record<string, string | number>> | undefined;
  /** 服务端汇总行标签（默认使用“总计”本地化文案）。 */
  serverSummaryLabel?: string | undefined;
  /** 声明式本地保存视图预设（表格顶部渲染视图切换/保存栏）。 */
  savedViews?: readonly SavedTableViewPreset[] | undefined;
  /** 本地保存视图的存储 key（缺省仅保留在当前会话内存）。 */
  savedViewsStorageKey?: string | undefined;
  /** 启用保存视图栏（即使未传预设也允许用户保存当前视图）。 */
  enableSavedViews?: boolean | undefined;
  /** 保存视图列表变化回调。 */
  onSavedViewsChange?: ((views: readonly SavedTableViewPreset[]) => void) | undefined;
  /** 开启电子表格矩形单元格拖拽/Shift 选区与底部实时聚合状态栏（Count/Sum/Avg/Min/Max）。 */
  cellRangeSelection?: boolean | undefined;
  /** 树形数据子节点字段名。 */
  childrenColumnName?: string | undefined;
  /** 树形表格是否默认展开全部节点。 */
  defaultExpandAllRows?: boolean | undefined;
  /** 异步懒加载树形子节点回调。 */
  loadChildren?: ((record: Record<string, unknown>, id: string | number) => Promise<Record<string, unknown>[]>) | undefined;
  /** 判断节点是否可懒加载子节点。 */
  canLoadChildren?: ((record: Record<string, unknown>) => boolean) | undefined;
  /** 批量操作栏形态：行内（默认）或底部悬浮。 */
  batchBarVariant?: 'inline' | 'floating' | undefined;
  /** 开启大数据量虚拟滚动窗口裁剪；传 `'auto'` 时在当前展示行数达到 `virtualThreshold` 后自动无缝启用二维虚拟视口。 */
  virtual?: boolean | 'auto' | undefined;
  /** `virtual="auto"` 模式下的自动启用行数阈值（默认 `150`）。 */
  virtualThreshold?: number | undefined;
  /** 虚拟滚动行高（px）。 */
  virtualRowHeight?: number | undefined;
  /** 虚拟滚动视口高度（px）。 */
  virtualViewportHeight?: number | undefined;
  deleteVariables?: unknown;
  /** 团队/系统视图；写入需要 Provider 能力和显式可写标记。 */
  savedViewProvider?: SavedListViewProvider;
  /** 显式允许唯一的远程默认视图在无 URL/个人活动视图时初始化页面。 */
  applyRemoteDefaultView?: boolean;
  /** 提供任务名后按当前筛选/排序提交全量导出；未提供时仍导出当前已加载页。 */
  exportTaskName?: string;
  exportTaskProvider?: TaskProvider;
  exportTaskIdempotencyKey?: string;
  exportFormat?: ExportFormat;
  exportMaxItemCount?: number;
  /** Optional record-scoped detail workspace sections. Audit uses the existing AuditLogProvider. */
  detailWorkspace?: DetailWorkspaceSectionsConfig;
  /** 受控冻结列配置（left/right）。 */
  columnPinning?: SavedListViewColumnPinning | undefined;
  /** 非受控默认冻结列配置（left/right）。 */
  defaultColumnPinning?: SavedListViewColumnPinning | undefined;
  onColumnPinningChange?: ((pinning: SavedListViewColumnPinning) => void) | undefined;
  /** 启用表头拖拽调整列宽与双击自动适配宽度。 */
  resizableColumns?: boolean | undefined;
  /** 启用表头拖拽重排与持久化。 */
  reorderableColumns?: boolean | undefined;
  /** 列宽与列顺序持久化 key（写入 localStorage）。 */
  columnLayoutStorageKey?: string | undefined;
  /** 列宽变化回调。 */
  onColumnWidthChange?: ((columnId: string, width: number, allWidths: Record<string, number>) => void) | undefined;
  /** 列顺序变化回调。 */
  onColumnOrderChange?: ((order: string[]) => void) | undefined;
  /** 声明式多级分组表头。 */
  columnGroups?: AutoTableColumnGroup[] | undefined;
  /** 单元格合并回调（rowSpan / colSpan）。 */
  cellSpan?: ((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined) | undefined;
  /** 声明式层级自动纵向合并列（从左到右按父分组边界自动合并连续相同值）。 */
  autoRowSpan?: readonly string[] | AutoRowSpanOptions | undefined;
  /** 选择模式：多选（默认）或单选。 */
  selectionMode?: 'checkbox' | 'radio' | undefined;
  /** 控制行是否允许被选中。 */
  getRowSelectable?: ((record: Record<string, unknown>) => boolean) | undefined;
  /** 不可选行悬浮提示文案。 */
  rowDisabledReason?: ((record: Record<string, unknown>) => string | undefined) | undefined;
  onSelectionChange?: ((selectedIds: Array<string | number>, selection: BatchSelection) => void) | undefined;
  /** 筛选渲染形态：弹出菜单（默认）或展开式顶部筛选条。 */
  filterMode?: 'popover' | 'bar' | 'light' | undefined;
  /** 自动轮询间隔（毫秒）。 */
  pollingInterval?: number | undefined;
  /** 动态或静态轮询间隔（毫秒或按当前数据计算）。 */
  polling?: number | ((dataSource: readonly Record<string, unknown>[]) => number) | undefined;
  /** 后台标签页是否继续轮询。 */
  pollingInBackground?: boolean | undefined;
  /** 开启表格行拖拽/键盘排序手柄。 */
  draggableRows?: boolean | undefined;
  /** 指定渲染拖拽排序手柄的列 key。 */
  dragSortKey?: string | undefined;
  /** 自定义拖拽手柄渲染器。 */
  dragSortHandlerRender?: Snippet<[{ rowData: Record<string, unknown>; index: number; id: string | number }]> | undefined;
  onRowReorder?: ((fromIndex: number, toIndex: number, rows: Record<string, unknown>[]) => void | Promise<void>) | undefined;
  /** 命令式引用回调：暴露 reload / reset / clearSelection / getSelectedIds 等动作。 */
  actionRef?: ((actions: AutoTableActionRef) => void) | undefined;
  /** 查询表单命令式引用回调。 */
  formRef?: ((form: AutoTableFormRef) => void) | undefined;
  /** 窗口获得焦点或标签页恢复可见时自动刷新列表。 */
  revalidateOnFocus?: boolean | undefined;
  /** 表格与工具栏之间的额外渲染区域。 */
  tableExtraRender?: Snippet<[{ data: Record<string, unknown>[]; total: number; selectedIds: Array<string | number> }]> | undefined;
  /** 幽灵模式（去除外层卡片边框与背景）。 */
  ghost?: boolean | undefined;
  /** 控制搜索栏或表格卡片边框。 */
  cardBordered?: boolean | { search?: boolean; table?: boolean } | undefined;
  /** 翻页时是否保留已选行键（默认保留）。 */
  preserveSelectedRowKeys?: boolean | undefined;
  /** 查询提交前的数据转换钩子。 */
  beforeSearchSubmit?: ((params: Record<string, unknown>) => Record<string, unknown>) | undefined;
  /** 视图模式：表格（默认）或卡片网格。 */
  viewMode?: 'table' | 'card' | undefined;
  /** 是否显示表格/卡片视图切换按钮。 */
  allowViewSwitch?: boolean | undefined;
  /** 卡片视图自定义渲染槽位。 */
  cardRender?: Snippet<[{ record: Record<string, unknown>; id: string | number; selected: boolean; toggleSelect: () => void }]> | undefined;
  /** 长列表吸顶表头。 */
  stickyHeader?: boolean | undefined;
  /** 顶部状态快捷切换标签栏。 */
  toolbarTabs?: readonly AutoTableToolbarTab[] | undefined;
  /** 当前激活的工具栏状态标签 key。 */
  activeToolbarTab?: string | undefined;
  onToolbarTabChange?: ((key: string) => void) | undefined;
  /** 启用表头字段弹出筛选（ColumnHeaderFilter）。 */
  headerFilter?: boolean | undefined;
  /** 启用多列组合排序与优先级序号显示。 */
  multiSort?: boolean | undefined;
  /** 行级条件样式类名。 */
  rowClassName?: ((record: Record<string, unknown>, index: number) => string | undefined) | undefined;
  /** 行点击事件（自动忽略内部按钮/输入控件点击）。 */
  onRowClick?: ((record: Record<string, unknown>, index: number, event: MouseEvent) => void) | undefined;
  /** 行双击事件（自动忽略内部按钮/输入控件点击）。 */
  onRowDoubleClick?: ((record: Record<string, unknown>, index: number, event: MouseEvent) => void) | undefined;
  bordered?: boolean | undefined;
  /** Table size preset across compact/default/large row tiers. */
  size?: 'mini' | 'small' | 'default' | 'large' | 'middle' | undefined;
  /** Enable alternating striped row surfaces. */
  stripe?: boolean | undefined;
  params?: Record<string, unknown> | undefined;
  manualRequest?: boolean | undefined;
  debounceTime?: number | undefined;
  tableAlertRender?: false | Snippet<[{ selectedRowKeys: Array<string | number>; selectedRows: Record<string, unknown>[]; onCleanSelected: () => void }]> | undefined;
  tableAlertOptionRender?: Snippet<[{ selectedRowKeys: Array<string | number>; onCleanSelected: () => void }]> | undefined;
  /** 空单元格默认占位文本（例如 `'-'` 或 `'—'`）；设为 `false` 关闭占位。 */
  columnEmptyText?: string | false | undefined;
  /** 开启超宽表格水平列虚拟窗口裁剪（保留左右固定列与控制列常驻）。 */
  columnVirtualization?: boolean | undefined;
  /** 水平列虚拟窗口两侧预渲染缓冲列数。 */
  columnOverscan?: number | undefined;
  /** 开启电子表格式方向键单元格焦点漫游、Shift 矩形选区扩展与 Ctrl/Cmd+C TSV 复制。 */
  cellNavigation?: boolean | undefined;
  /** Ctrl/Cmd+C 触发单元格选区 TSV 复制时的回调。 */
  onCellCopy?: ((tsv: string, range: GridCellRange) => void) | undefined;
  /** Table 语义化 DOM 槽位类名定制。 */
  classNames?: SemanticSlotResolver<SemanticSlotsFor<'Table'>> | undefined;
  /** Table 语义化 DOM 槽位内联样式定制。 */
  styles?: SemanticSlotResolver<SemanticSlotsFor<'Table'>> | undefined;
  /** 开启表格级单委托单元格省略溢出提示（默认开启，设为 false 关闭）。 */
  overflowTooltip?: boolean | { maxTooltipWidthPx?: number } | undefined;
  search?: AutoTableSearchConfig | false | undefined;
  columnsState?: AutoTableColumnsStateConfig | undefined;
  toolbar?: AutoTableToolbarConfig | undefined;
  editable?: AutoTableEditableConfig | undefined;
}
