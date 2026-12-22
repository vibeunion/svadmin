export type TableSavedViewDensity = 'compact' | 'default' | 'comfortable';
export type SavedTableViewDensity = TableSavedViewDensity;

export interface SavedTableViewPreset {
  readonly id: string;
  readonly name: string;
  readonly isDefault?: boolean;
  readonly shared?: boolean;
  readonly filters?: Record<string, unknown>;
  readonly sorting?: readonly { readonly id: string; readonly desc: boolean }[];
  readonly columnOrder?: readonly string[];
  readonly columnWidths?: Record<string, number>;
  readonly hiddenColumns?: readonly string[];
  readonly pinnedColumns?: {
    readonly left?: readonly string[];
    readonly right?: readonly string[];
  };
  readonly density?: TableSavedViewDensity;
}

export type SavedTableViewStatePatch = Partial<Omit<SavedTableViewPreset, 'id' | 'name'>>;

export interface TableSavedViewsControllerOptions {
  readonly storageKey?: string | undefined;
  readonly presets?: readonly SavedTableViewPreset[] | undefined;
  readonly initialViews?: readonly SavedTableViewPreset[] | undefined;
  readonly captureState?: (() => SavedTableViewStatePatch) | undefined;
  readonly applyState?: ((preset: SavedTableViewPreset) => void) | undefined;
  readonly onSavedViewsChange?: ((views: readonly SavedTableViewPreset[]) => void) | undefined;
  readonly onApply?: ((preset: SavedTableViewPreset) => void) | undefined;
  readonly onActiveChange?: ((id: string | null) => void) | undefined;
}

export interface TableSavedViewsController {
  readonly storageKey: string | undefined;
  readonly views: readonly SavedTableViewPreset[];
  readonly savedViews: readonly SavedTableViewPreset[];
  readonly activeId: string | null;
  readonly activeView: SavedTableViewPreset | undefined;
  getViews(): readonly SavedTableViewPreset[];
  getActiveView(): SavedTableViewPreset | undefined;
  setActive(id: string | null): void;
  applyView(id: string): SavedTableViewPreset | undefined;
  applyPreset(preset: SavedTableViewPreset): void;
  saveCurrentView(name: string, overrides?: SavedTableViewStatePatch): SavedTableViewPreset | undefined;
  addView(preset: SavedTableViewPreset): SavedTableViewPreset;
  updateView(id: string, patch: Partial<SavedTableViewPreset>): SavedTableViewPreset | undefined;
  deleteView(id: string): boolean;
  setViews(views: readonly SavedTableViewPreset[]): void;
  reset(): void;
  subscribe(listener: () => void): () => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clonePreset(preset: SavedTableViewPreset): SavedTableViewPreset {
  return {
    ...preset,
    ...(preset.filters ? { filters: { ...preset.filters } } : {}),
    ...(preset.sorting ? { sorting: preset.sorting.map((item) => ({ ...item })) } : {}),
    ...(preset.columnOrder ? { columnOrder: [...preset.columnOrder] } : {}),
    ...(preset.columnWidths ? { columnWidths: { ...preset.columnWidths } } : {}),
    ...(preset.hiddenColumns ? { hiddenColumns: [...preset.hiddenColumns] } : {}),
    ...(preset.pinnedColumns
      ? {
          pinnedColumns: {
            left: [...(preset.pinnedColumns.left ?? [])],
            right: [...(preset.pinnedColumns.right ?? [])],
          },
        }
      : {}),
  };
}

function sanitizeStoredPresets(raw: unknown): SavedTableViewPreset[] {
  if (!Array.isArray(raw)) return [];
  const result: SavedTableViewPreset[] = [];
  for (const entry of raw) {
    if (!isRecord(entry) || typeof entry['id'] !== 'string' || typeof entry['name'] !== 'string') continue;
    if (!entry['id'].trim() || !entry['name'].trim()) continue;
    result.push(clonePreset(entry as unknown as SavedTableViewPreset));
  }
  return result;
}

function readStoredViews(storageKey: string | undefined): SavedTableViewPreset[] {
  if (!storageKey || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    return sanitizeStoredPresets(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeStoredViews(storageKey: string | undefined, views: readonly SavedTableViewPreset[]): void {
  if (!storageKey || typeof localStorage === 'undefined') return;
  try {
    if (views.length === 0) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, JSON.stringify(views.map(clonePreset)));
  } catch {
    /* keep in-memory saved views when storage is unavailable */
  }
}

export function createTableSavedViewsController(
  options: TableSavedViewsControllerOptions = {},
): TableSavedViewsController {
  const storageKey = options.storageKey;
  const basePresets = (options.initialViews ?? options.presets ?? []).map(clonePreset);
  const baseIds = new Set(basePresets.map((preset) => preset.id));
  const storedViews = readStoredViews(storageKey).filter((preset) => !baseIds.has(preset.id));
  const customIds = new Set(storedViews.map((preset) => preset.id));
  let views: SavedTableViewPreset[] = [...basePresets, ...storedViews];
  const listeners = new Set<() => void>();
  let activeId: string | null = views.find((preset) => preset.isDefault)?.id ?? null;
  let sequence = 0;

  function currentCustomViews(): SavedTableViewPreset[] {
    return views.filter((preset) => customIds.has(preset.id) || !baseIds.has(preset.id));
  }

  function notifyViews(): void {
    const snapshot = views.map(clonePreset);
    writeStoredViews(storageKey, currentCustomViews());
    options.onSavedViewsChange?.(snapshot);
    for (const listener of [...listeners]) listener();
  }

  function notifyActive(): void {
    options.onActiveChange?.(activeId);
    for (const listener of [...listeners]) listener();
  }

  function setActive(id: string | null): void {
    if (activeId === id) return;
    activeId = id;
    notifyActive();
  }

  const controller: TableSavedViewsController = {
    storageKey,
    get views() {
      return views;
    },
    get savedViews() {
      return views;
    },
    get activeId() {
      return activeId;
    },
    get activeView() {
      return activeId ? views.find((preset) => preset.id === activeId) : undefined;
    },
    getViews() {
      return views;
    },
    getActiveView() {
      return activeId ? views.find((preset) => preset.id === activeId) : undefined;
    },
    setActive,
    applyView(id: string) {
      const preset = views.find((item) => item.id === id);
      if (!preset) return undefined;
      controller.applyPreset(preset);
      return preset;
    },
    applyPreset(preset: SavedTableViewPreset) {
      activeId = preset.id;
      options.applyState?.(preset);
      options.onApply?.(preset);
      notifyActive();
    },
    saveCurrentView(name: string, overrides?: SavedTableViewStatePatch) {
      const trimmed = name.trim();
      if (!trimmed) return undefined;
      const state = { ...(options.captureState?.() ?? {}), ...(overrides ?? {}) };
      const existingIndex = views.findIndex(
        (preset) => !baseIds.has(preset.id) && preset.name.trim().toLowerCase() === trimmed.toLowerCase(),
      );
      if (existingIndex >= 0) {
        const existing = views[existingIndex] as SavedTableViewPreset;
        const updated = clonePreset({ ...existing, ...state, id: existing.id, name: trimmed });
        views = views.map((item, index) => (index === existingIndex ? updated : item));
        activeId = updated.id;
        notifyViews();
        return updated;
      }
      sequence += 1;
      const id = `saved-view-${Date.now().toString(36)}-${sequence}`;
      const created = clonePreset({ ...state, id, name: trimmed });
      customIds.add(id);
      views = [...views, created];
      activeId = id;
      notifyViews();
      return created;
    },
    addView(preset: SavedTableViewPreset) {
      const created = clonePreset(preset);
      customIds.add(created.id);
      views = [...views.filter((item) => item.id !== created.id), created];
      notifyViews();
      return created;
    },
    updateView(id: string, patch: Partial<SavedTableViewPreset>) {
      const existing = views.find((preset) => preset.id === id);
      if (!existing) return undefined;
      const updated = clonePreset({ ...existing, ...patch, id: existing.id });
      views = views.map((preset) => (preset.id === id ? updated : preset));
      notifyViews();
      return updated;
    },
    deleteView(id: string) {
      const index = views.findIndex((preset) => preset.id === id);
      if (index < 0) return false;
      views = views.filter((preset) => preset.id !== id);
      customIds.delete(id);
      if (activeId === id) activeId = null;
      notifyViews();
      return true;
    },
    setViews(next: readonly SavedTableViewPreset[]) {
      views = next.map(clonePreset);
      for (const preset of views) {
        if (!baseIds.has(preset.id)) customIds.add(preset.id);
      }
      if (activeId && !views.some((preset) => preset.id === activeId)) activeId = null;
      notifyViews();
    },
    reset() {
      views = basePresets.map(clonePreset);
      customIds.clear();
      activeId = views.find((preset) => preset.isDefault)?.id ?? null;
      notifyViews();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };

  return controller;
}

export function isTableSavedViewActive(preset: SavedTableViewPreset, activeId: string | null): boolean {
  return activeId !== null && preset.id === activeId;
}
