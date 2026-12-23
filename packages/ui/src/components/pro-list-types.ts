import type { Snippet } from 'svelte';
import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';

export type ProListViewMode = 'list' | 'grid';

export interface ProListGridConfig {
  readonly column?: 1 | 2 | 3 | 4 | undefined;
  readonly gutter?: number | undefined;
}

export interface ProListMetaField<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly dataIndex?: string | undefined;
  readonly title?: string | undefined;
  readonly editable?: boolean | undefined;
  readonly search?: boolean | undefined;
  readonly render?: Snippet<[{ readonly item: T; readonly index: number; readonly value: unknown }]> | undefined;
}

export interface ProListMetas<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly title?: ProListMetaField<T> | undefined;
  readonly subTitle?: ProListMetaField<T> | undefined;
  readonly typeTag?: ProListMetaField<T> | undefined;
  readonly avatar?: ProListMetaField<T> | undefined;
  readonly description?: ProListMetaField<T> | undefined;
  readonly content?: ProListMetaField<T> | undefined;
  readonly actions?: ProListMetaField<T> | undefined;
  readonly extra?: ProListMetaField<T> | undefined;
}

export interface ProListRequestParams {
  readonly current: number;
  readonly pageSize: number;
  readonly keyword: string;
}

export interface ProListRequestResult<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly data: readonly T[];
  readonly total?: number | undefined;
  readonly success?: boolean | undefined;
}

export interface ProListRowSelection<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly selectedRowKeys?: readonly (string | number)[] | undefined;
  readonly onChange?: ((selectedRowKeys: (string | number)[], selectedRows: T[]) => void) | undefined;
}

export interface ProListExpandable {
  readonly expandedRowKeys?: readonly (string | number)[] | undefined;
  readonly defaultExpandAllRows?: boolean | undefined;
  readonly onExpandedRowsChange?: ((expandedRowKeys: (string | number)[]) => void) | undefined;
}

export interface ProListEditable<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly onSave?: ((key: string | number, updatedItem: T, originItem: T) => void | Promise<void>) | undefined;
  readonly onCancel?: ((key: string | number, originItem: T) => void) | undefined;
}

export interface ProListPaginationConfig {
  readonly current?: number | undefined;
  readonly pageSize?: number | undefined;
  readonly defaultPageSize?: number | undefined;
  readonly showSizeChanger?: boolean | undefined;
  readonly showQuickJumper?: boolean | undefined;
}

export interface ProListProps<T extends Record<string, unknown> = Record<string, unknown>> {
  headerTitle?: string | Snippet | undefined;
  toolbarActions?: Snippet | undefined;
  dataSource?: readonly T[] | undefined;
  request?: ((params: ProListRequestParams) => Promise<ProListRequestResult<T>>) | undefined;
  rowKey?: string | ((item: T, index: number) => string | number) | undefined;
  metas?: ProListMetas<T> | undefined;
  grid?: ProListGridConfig | undefined;
  viewMode?: ProListViewMode | undefined;
  showViewToggle?: boolean | undefined;
  onViewModeChange?: ((mode: ProListViewMode) => void) | undefined;
  search?: boolean | { readonly placeholder?: string | undefined } | undefined;
  keyword?: string | undefined;
  onSearch?: ((keyword: string) => void) | undefined;
  rowSelection?: ProListRowSelection<T> | false | undefined;
  tableAlertOptionRender?: Snippet<[{ readonly selectedRowKeys: readonly (string | number)[]; readonly selectedRows: readonly T[]; readonly onCleanSelected: () => void }]> | undefined;
  expandable?: ProListExpandable | undefined;
  expandedRowRender?: Snippet<[{ readonly item: T; readonly index: number }]> | undefined;
  editable?: ProListEditable<T> | false | undefined;
  pagination?: ProListPaginationConfig | false | undefined;
  size?: 'small' | 'default' | 'large' | undefined;
  split?: boolean | undefined;
  bordered?: boolean | undefined;
  hoverable?: boolean | undefined;
  loading?: boolean | undefined;
  emptyText?: string | undefined;
  onRowClick?: ((item: T, index: number) => void) | undefined;
  classNames?: SemanticSlotResolver<SemanticSlotsFor<'ProList'>> | undefined;
  styles?: SemanticSlotResolver<SemanticSlotsFor<'ProList'>> | undefined;
  class?: string | undefined;
  style?: string | undefined;
}
