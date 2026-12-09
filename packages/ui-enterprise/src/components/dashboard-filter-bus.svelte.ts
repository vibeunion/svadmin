import { getContext, setContext } from 'svelte';

export interface DashboardFilterEntry {
  field: string;
  value: string | number | boolean;
  label?: string | undefined;
  sourceWidgetId?: string | undefined;
}

export interface DashboardFilterBus {
  readonly filters: Record<string, DashboardFilterEntry>;
  readonly activeList: DashboardFilterEntry[];
  setFilter: (entry: DashboardFilterEntry) => void;
  toggleFilter: (entry: DashboardFilterEntry) => void;
  clearFilter: (field: string) => void;
  clearAll: () => void;
  matches: (record: Record<string, unknown>, ignoreFields?: readonly string[]) => boolean;
}

const DASHBOARD_FILTER_BUS_KEY = Symbol('svadmin-dashboard-filter-bus');

/** 在仪表盘布局容器内注入跨组件联动筛选总线。 */
export function provideDashboardFilterBus(
  initialFilters: Record<string, DashboardFilterEntry> = {},
  onChange?: (filters: Record<string, DashboardFilterEntry>) => void,
): DashboardFilterBus {
  let state = $state<Record<string, DashboardFilterEntry>>({ ...initialFilters });
  const activeList = $derived(Object.values(state));

  function notify(next: Record<string, DashboardFilterEntry>): void {
    state = next;
    onChange?.({ ...next });
  }

  const bus: DashboardFilterBus = {
    get filters() {
      return state;
    },
    get activeList() {
      return activeList;
    },
    setFilter(entry) {
      notify({ ...state, [entry.field]: entry });
    },
    toggleFilter(entry) {
      const existing = state[entry.field];
      if (existing && existing.value === entry.value) {
        const next = Object.fromEntries(
          Object.entries(state).filter(([key]) => key !== entry.field),
        );
        notify(next);
        return;
      }
      notify({ ...state, [entry.field]: entry });
    },
    clearFilter(field) {
      if (!(field in state)) return;
      const next = Object.fromEntries(
        Object.entries(state).filter(([key]) => key !== field),
      );
      notify(next);
    },
    clearAll() {
      if (Object.keys(state).length === 0) return;
      notify({});
    },
    matches(record, ignoreFields = []) {
      const ignored = new Set(ignoreFields);
      for (const entry of Object.values(state)) {
        if (ignored.has(entry.field)) continue;
        if (record[entry.field] !== entry.value) return false;
      }
      return true;
    },
  };

  setContext(DASHBOARD_FILTER_BUS_KEY, bus);
  return bus;
}

/** 读取当前仪表盘容器注入的跨组件筛选总线（无上下文时安全返回 null）。 */
export function useDashboardFilterBus(): DashboardFilterBus | null {
  try {
    return getContext<DashboardFilterBus | undefined>(DASHBOARD_FILTER_BUS_KEY) ?? null;
  } catch {
    return null;
  }
}
