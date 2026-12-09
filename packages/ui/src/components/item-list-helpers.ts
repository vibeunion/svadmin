import type { Snippet } from 'svelte';
import type { ValueEnumMap } from '@svadmin/core';

export interface ProListActionItem {
  key?: string | undefined;
  label: string;
  disabled?: boolean | undefined;
  onClick?: ((item: ListItem) => void) | undefined;
}

export interface ProListMetaFieldConfig {
  dataIndex?: string | undefined;
  valueType?: string | undefined;
  valueEnum?: ValueEnumMap | undefined;
  search?: boolean | undefined;
  onAction?: ((action: { key: string; label: string }, item: ListItem) => void) | undefined;
  render?: Snippet<[{ item: ListItem; record: Record<string, unknown> }]> | undefined;
}

export type ProListMetaSpec = string | ProListMetaFieldConfig;

export interface ProListMetas {
  avatar?: ProListMetaSpec;
  title?: ProListMetaSpec;
  subTitle?: ProListMetaSpec;
  description?: ProListMetaSpec;
  content?: ProListMetaSpec;
  extra?: ProListMetaSpec;
  actions?: ProListMetaSpec;
  type?: ProListMetaSpec;
  status?: ProListMetaSpec;
  search?: ProListMetaSpec;
}

export interface ProListPaginationConfig {
  current?: number | undefined;
  defaultCurrent?: number | undefined;
  pageSize?: number | undefined;
  defaultPageSize?: number | undefined;
  total?: number | undefined;
  pageSizeOptions?: readonly number[] | undefined;
  showQuickJumper?: boolean | undefined;
  showSizeChanger?: boolean | undefined;
  showTotal?: boolean | ((total: number, range: [number, number]) => string) | undefined;
  simple?: boolean | undefined;
  hideOnSinglePage?: boolean | undefined;
  onChange?: ((page: number, pageSize: number) => void) | undefined;
  onShowSizeChange?: ((current: number, size: number) => void) | undefined;
}

export interface ProListCardProps {
  bordered?: boolean | undefined;
  hoverable?: boolean | undefined;
  shadow?: boolean | undefined;
  class?: string | undefined;
}

export interface ProListGridConfig {
  cols?: 1 | 2 | 3 | 4 | number | undefined;
  column?: number | undefined;
  gutter?: number | [number, number] | undefined;
  xs?: number | undefined;
  sm?: number | undefined;
  md?: number | undefined;
  lg?: number | undefined;
  xl?: number | undefined;
  xxl?: number | undefined;
}

export interface ProListToolbarConfig {
  title?: string | undefined;
  subTitle?: string | undefined;
  search?: { placeholder?: string | undefined; onSearch?: ((value: string) => void) | undefined } | undefined;
  actions?: Snippet | undefined;
  filter?: Snippet | undefined;
  menu?: { items: Array<{ key: string; label: string }>; activeKey?: string | undefined; onChange?: ((key: string) => void) | undefined } | undefined;
}

export interface ProListRowSelection {
  selectedRowKeys?: string[] | undefined;
  defaultSelectedRowKeys?: string[] | undefined;
  type?: 'checkbox' | 'radio' | undefined;
  onChange?: ((selectedRowKeys: string[], selectedRows: ListItem[]) => void) | undefined;
  getCheckboxProps?: ((item: ListItem) => { disabled?: boolean | undefined }) | undefined;
}

export interface ListItem {
  id: string;
  title: string;
  subTitle?: string;
  description?: string;
  content?: string;
  avatar?: string;
  type?: string;
  status?: string;
  tags?: string[];
  extra?: string;
  disabled?: boolean;
  meta?: Record<string, unknown>;
}

export interface ProListEditableActionContext {
  item: ListItem;
  key: string;
  isEditing: boolean;
  save: () => Promise<void>;
  cancel: () => void;
  edit: () => void;
  remove: () => Promise<void>;
}

export interface ProListEditableConfig {
  type?: 'single' | 'multiple' | undefined;
  editableKeys?: string[] | undefined;
  onChange?: ((editableKeys: string[], editableRows: ListItem[]) => void) | undefined;
  onSave?: ((key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> | void) | undefined;
  onCancel?: ((key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> | void) | undefined;
  onDelete?: ((key: string, row: Record<string, unknown>) => Promise<void> | void) | undefined;
  actionRender?: Snippet<[ProListEditableActionContext]> | undefined;
}

export interface ProListProps {
  items?: ListItem[];
  dataSource?: ListItem[];
  resource?: string;
  request?: (params: { page: number; pageSize: number; search: string }) => Promise<{ data: Array<ListItem | Record<string, unknown>>; total: number }>;
  metas?: ProListMetas;
  bordered?: boolean;
  split?: boolean;
  loading?: boolean;
  scrollLoading?: boolean;
  hoverable?: boolean;
  size?: 'small' | 'default' | 'large';
  emptyText?: string;
  rowKey?: string;
  titleField?: string;
  descriptionField?: string;
  grid?: boolean | ProListGridConfig;
  allowViewSwitch?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  selectable?: boolean;
  selectedKeys?: string[];
  expandable?: boolean;
  expandedKeys?: string[];
  pagination?: boolean | ProListPaginationConfig;
  virtualList?: boolean | { itemHeight?: number; height?: number };
  virtual?: boolean | undefined;
  itemHeight?: number | undefined;
  viewportHeight?: number | undefined;
  toolbar?: ProListToolbarConfig | undefined;
  itemCardProps?: ProListCardProps | ((item: ListItem, index: number) => ProListCardProps) | undefined;
  rowSelection?: ProListRowSelection | undefined;
  onMetaAction?: ((action: { key: string; label: string }, item: ListItem) => void) | undefined;
  itemLayout?: 'horizontal' | 'vertical';
  showActions?: 'hover' | 'always';
  showExtra?: 'hover' | 'always';
  editable?: ProListEditableConfig | undefined;
  actionRef?: ((actions: { reload: () => void; reset: () => void }) => void) | undefined;
  loadMore?: Snippet;
  onReachBottom?: () => void;
  header?: Snippet;
  footer?: Snippet;
  batchActions?: Snippet<[{ selectedKeys: string[]; clear: () => void }]>;
  actions?: Snippet<[ListItem]>;
  extraSlot?: Snippet<[ListItem]>;
  expandedRowRender?: Snippet<[ListItem]>;
  onSelectionChange?: (keys: string[]) => void;
  renderItem?: Snippet<[ListItem]>;
  children?: Snippet | Snippet<[ListItem]>;
  class?: string;
}

export function metaKey(spec: ProListMetaSpec | undefined, fallback: string): string {
  if (typeof spec === 'string') return spec;
  return spec?.dataIndex ?? fallback;
}

export function metaConfig(spec: ProListMetaSpec | undefined): ProListMetaFieldConfig | undefined {
  return spec && typeof spec === 'object' ? spec : undefined;
}

export function mapRecordWithMetas(
  record: ListItem | Record<string, unknown>,
  metas: ProListMetas | undefined,
  rowKey: string,
  titleField: string,
  descriptionField: string,
): ListItem {
  const rec = record as Record<string, unknown>;
  const nestedMeta =
    rec['meta'] && typeof rec['meta'] === 'object' && !Array.isArray(rec['meta'])
      ? (rec['meta'] as Record<string, unknown>)
      : undefined;
  const readRec = (key: string): unknown => rec[key] ?? nestedMeta?.[key];
  const tKey = metaKey(metas?.title, titleField);
  const dKey = metaKey(metas?.description, descriptionField);
  const base: ListItem = {
    id: String(rec[rowKey] ?? rec['id'] ?? ''),
    title: String(readRec(tKey) ?? rec['name'] ?? rec[rowKey] ?? ''),
    meta: nestedMeta ? { ...rec, ...nestedMeta } : rec,
  };
  const subVal = readRec(metaKey(metas?.subTitle, 'subTitle'));
  if (subVal !== undefined && subVal !== null) base.subTitle = String(subVal);
  const descVal = readRec(dKey);
  if (descVal !== undefined && descVal !== null) base.description = String(descVal);
  const avVal = readRec(metaKey(metas?.avatar, 'avatar'));
  if (avVal !== undefined && avVal !== null) base.avatar = String(avVal);
  const contentVal = readRec(metaKey(metas?.content, 'content'));
  if (contentVal !== undefined && contentVal !== null) base.content = String(contentVal);
  if (Array.isArray(rec['tags'])) base.tags = rec['tags'].map(String);
  const extraVal = readRec(metaKey(metas?.extra, 'extra'));
  if (extraVal != null) base.extra = String(extraVal);
  const typeVal = readRec(metaKey(metas?.type, 'type'));
  if (typeVal != null) base.type = String(typeVal);
  const statusVal = readRec(metaKey(metas?.status, 'status'));
  if (statusVal != null) base.status = String(statusVal);
  if (typeof rec['disabled'] === 'boolean') base.disabled = rec['disabled'];
  return base;
}

export function buildItemListGridStyle(grid: boolean | ProListGridConfig | undefined): string | undefined {
  if (!grid) return undefined;
  const gridObj = typeof grid === 'object' ? grid : null;
  const baseCols = Math.max(1, gridObj?.column ?? gridObj?.cols ?? 3);
  const hasExplicitBreakpoints = Boolean(
    gridObj && (gridObj.xs || gridObj.sm || gridObj.md || gridObj.lg || gridObj.xl || gridObj.xxl),
  );
  const xsCols = gridObj?.xs ?? (gridObj?.column && !hasExplicitBreakpoints ? baseCols : 1);
  const smCols = gridObj?.sm ?? (hasExplicitBreakpoints ? xsCols : Math.min(2, baseCols));
  const mdCols = gridObj?.md ?? smCols;
  const lgCols = gridObj?.lg ?? (hasExplicitBreakpoints ? mdCols : baseCols);
  const xlCols = gridObj?.xl ?? lgCols;
  const xxlCols = gridObj?.xxl ?? xlCols;
  const gx = gridObj?.gutter !== undefined ? (Array.isArray(gridObj.gutter) ? gridObj.gutter[0] : gridObj.gutter) : 12;
  const gy = gridObj?.gutter !== undefined ? (Array.isArray(gridObj.gutter) ? gridObj.gutter[1] : gridObj.gutter) : 12;
  return `--il-cols: ${xsCols}; --il-cols-sm: ${smCols}; --il-cols-md: ${mdCols}; --il-cols-lg: ${lgCols}; --il-cols-xl: ${xlCols}; --il-cols-2xl: ${xxlCols}; column-gap: ${gx}px; row-gap: ${gy}px;`;
}

export function resolveItemListGridCols(grid: boolean | ProListGridConfig | undefined): number {
  if (!grid) return 1;
  if (typeof grid !== 'object') return 3;
  return Math.max(1, grid.column ?? grid.cols ?? grid.lg ?? grid.md ?? grid.sm ?? grid.xs ?? 3);
}

export function filterItemListBySearch(
  rawItems: readonly ListItem[],
  searchQuery: string,
  metas: ProListMetas | undefined,
): ListItem[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return [...rawItems];
  const titleSearchable = metaConfig(metas?.title)?.search !== false;
  const subSearchable = metaConfig(metas?.subTitle)?.search !== false;
  const descSearchable = metaConfig(metas?.description)?.search !== false;
  const contentSearchable = metaConfig(metas?.content)?.search !== false;
  const extraSearchable = metaConfig(metas?.extra)?.search !== false;
  const customSearchKey = metas?.search ? metaKey(metas.search, '') : '';
  return rawItems.filter((item) => {
    if (titleSearchable && item.title.toLowerCase().includes(q)) return true;
    if (descSearchable && item.description && item.description.toLowerCase().includes(q)) return true;
    if (subSearchable && item.subTitle && item.subTitle.toLowerCase().includes(q)) return true;
    if (contentSearchable && item.content && item.content.toLowerCase().includes(q)) return true;
    if (extraSearchable && item.extra && item.extra.toLowerCase().includes(q)) return true;
    if (customSearchKey && item.meta && String(item.meta[customSearchKey] ?? '').toLowerCase().includes(q)) return true;
    return false;
  });
}
