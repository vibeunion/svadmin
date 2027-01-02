/**
 * GPUI 桌面工作台状态机公共类型契约（零运行时代码）。
 */
import type {
  AdminConfig,
  AdminConfigDiagnostic,
  AdminResourceInput,
  BaseRecord,
  DataProviderInput,
  FieldDefinition,
  ResolvedAdminConfig,
  ResourceDefinition,
  Sort,
} from '@svadmin/core/kernel';
import type {
  GpuiAccentPreset,
  GpuiPalette,
  GpuiThemeMode,
} from './theme.js';

export type GpuiViewMode = 'list' | 'create' | 'edit' | 'show';
export type GpuiDataState = 'loading' | 'refreshing' | 'ready' | 'empty' | 'error';

export interface GpuiMenuGroup {
  readonly name: string;
  readonly resources: readonly ResourceDefinition[];
}

export interface GpuiCommandItem {
  readonly id: string;
  readonly label: string;
  readonly category: 'navigation' | 'action' | 'theme';
  readonly shortcut?: string | undefined;
  readonly description?: string | undefined;
  readonly run: () => void | Promise<void>;
}

export interface GpuiCommandPaletteState {
  readonly isOpen: boolean;
  readonly query: string;
  readonly highlightedIndex: number;
  readonly filteredCommands: readonly GpuiCommandItem[];
  open(): void;
  close(): void;
  toggle(): void;
  setQuery(nextQuery: string): void;
  moveHighlight(delta: number): void;
  executeHighlighted(): Promise<boolean>;
  executeCommand(id: string): Promise<boolean>;
}

export interface GpuiWorkbenchConfigOptions {
  readonly config: AdminConfig;
  readonly title?: string | undefined;
  readonly initialResource?: string | undefined;
  readonly defaultTheme?: GpuiThemeMode | undefined;
  readonly accent?: GpuiAccentPreset | undefined;
  readonly pageSize?: number | undefined;
}

export interface GpuiWorkbenchDirectOptions {
  readonly dataProvider: DataProviderInput;
  readonly resources: readonly AdminResourceInput[];
  readonly title?: string | undefined;
  readonly initialResource?: string | undefined;
  readonly defaultTheme?: GpuiThemeMode | undefined;
  readonly accent?: GpuiAccentPreset | undefined;
  readonly pageSize?: number | undefined;
}

export type GpuiWorkbenchOptions = GpuiWorkbenchConfigOptions | GpuiWorkbenchDirectOptions;

export interface DesktopWorkbench {
  readonly title: string;
  readonly resolvedConfig: ResolvedAdminConfig;
  readonly diagnostics: readonly AdminConfigDiagnostic[];
  readonly allResources: readonly ResourceDefinition[];
  readonly resources: readonly ResourceDefinition[];
  readonly menuGroups: readonly GpuiMenuGroup[];
  readonly activeResourceName: string | null;
  readonly activeResource: ResourceDefinition | null;
  readonly listFields: readonly FieldDefinition[];
  readonly showFields: readonly FieldDefinition[];
  readonly formFields: readonly FieldDefinition[];
  readonly viewMode: GpuiViewMode;
  readonly activeRecordId: string | number | null;
  readonly activeRecord: BaseRecord | null;
  readonly rows: readonly BaseRecord[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
  readonly searchQuery: string;
  readonly sort: Sort | null;
  readonly selectedIds: readonly (string | number)[];
  readonly dataState: GpuiDataState;
  readonly errorMessage: string | null;
  readonly formDraft: Readonly<Record<string, string | boolean>>;
  readonly formErrors: Readonly<Record<string, string>>;
  readonly formSubmitError: string | null;
  readonly isSubmitting: boolean;
  readonly isDirty: boolean;
  readonly themeMode: GpuiThemeMode;
  readonly accent: GpuiAccentPreset;
  readonly palette: GpuiPalette;
  readonly statusMessage: string | null;
  readonly commandPalette: GpuiCommandPaletteState;
  selectResource(name: string): Promise<void>;
  refresh(): Promise<void>;
  setSearchQuery(nextQuery: string): Promise<void>;
  toggleSort(fieldKey: string): Promise<void>;
  setPage(nextPage: number): Promise<void>;
  toggleRowSelection(id: string | number): void;
  toggleSelectAll(): void;
  clearSelection(): void;
  openCreate(): void;
  openEdit(record: BaseRecord): void;
  openShow(record: BaseRecord): void;
  backToList(): void;
  setFieldValue(key: string, value: string | boolean): void;
  submitForm(): Promise<boolean>;
  deleteRecord(id: string | number): Promise<boolean>;
  deleteSelected(): Promise<boolean>;
  toggleTheme(): void;
  setThemeMode(mode: GpuiThemeMode): void;
}
