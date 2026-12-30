<script lang="ts">
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { captureAdminContext, captureAuthSession, type RegisteredAccessControlProvider } from '@svadmin/core';
  import { buildPivot, buildPivotCacheKey, buildPivotDrilldown, decodePivotResult, snapshotPivotQuery, formatPivotValue, type PivotCache, type PivotProvider, type PivotQuery, type PivotResult, type PivotDrilldown } from '@svadmin/core/pivot';
  import type { Filter } from '@svadmin/core';
  import { definedOptions } from '@svadmin/core/options';
  import { snapshotPlainData } from '@svadmin/core/schema';
  import { RotateCw, ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, Download } from '@lucide/svelte';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';
  import { buildXlsxBytes } from './export-binary.js';
  import { buildMultiPivotModel, buildSinglePivotExportRows, type MultiPivotMeasure, type MultiPivotRow } from './pivot-table-helpers.js';

  export type AggregationFn = import('@svadmin/core/pivot').PivotAggregation;

  interface Props {
    data?: Record<string, unknown>[];
    rowField: string;
    rowFields?: string[] | undefined;
    rowLabel?: string;
    columnField: string;
    columnLabel?: string;
    valueField: string;
    valueLabel?: string;
    aggregator?: AggregationFn;
    measures?: Array<{ key: string; label?: string | undefined; aggregator?: AggregationFn | undefined }> | undefined;
    formatValue?: (val: number) => string;
    loading?: boolean;
    error?: string | undefined;
    onRetry?: () => void;
    onDrillDown?: (input: PivotDrilldown) => void | Promise<void>;
    ariaLabel?: string;
    class?: string;
    resource?: string;
    provider?: PivotProvider | undefined;
    cache?: PivotCache;
    /** 由宿主提供的身份、租户和授权版本作用域键；服务端模式必须非空。 */
    scopeKey?: string;
    filters?: Filter[];
    meta?: Record<string, unknown>;
    enabled?: boolean;
    accessCheck?: boolean;
    aggregateData?: unknown;
    enableExport?: boolean | undefined;
    exportFilename?: string | undefined;
    virtualThreshold?: number | undefined;
    rowHeight?: number | undefined;
    viewportHeight?: number | undefined;
    collapsibleSubtotals?: boolean | undefined;
  }

  let {
    data = [],
    rowField,
    rowFields,
    rowLabel = rowField,
    columnField,
    columnLabel = columnField,
    valueField,
    valueLabel = valueField,
    aggregator = 'sum',
    measures,
    formatValue,
    loading = false,
    error,
    onRetry,
    onDrillDown,
    ariaLabel,
    class: className = '',
    resource = '',
    provider,
    cache,
    scopeKey,
    filters,
    meta,
    enabled = true,
    accessCheck = true,
    aggregateData,
    enableExport = true,
    exportFilename = 'pivot-table',
    virtualThreshold = 50,
    rowHeight = 34,
    viewportHeight = 360,
    collapsibleSubtotals = true,
  }: Props = $props();

  const i18n = useTranslation();
  const adminContext = captureAdminContext();
  const authScope = $derived(captureAuthSession(adminContext.authProvider));
  const tenantScope = $derived(adminContext.tenantCacheKey?.__svadminTenant);
  const permissionProvider = $derived(accessCheck ? adminContext.accessControlProvider : null);
  let remotePivot = $state<PivotResult | undefined>(undefined);
  let remoteLoading = $state(false);
  let remoteError = $state<PivotResult['error']>();
  let remotePermissionDenied = $state(false);
  let retryVersion = $state(0);
  let requestEpoch = 0;
  let requestOwner = $state.raw<{
    provider: PivotProvider | undefined;
    query: PivotQuery | undefined;
    scope: string | undefined;
    enabled: boolean;
    retry: number;
    permission: RegisteredAccessControlProvider | null;
    cache: PivotCache | undefined;
    cacheProviderKey: string | undefined;
    authScope: ReturnType<typeof captureAuthSession>;
    tenantScope: typeof tenantScope;
  }>();
  const remoteQuery = $derived(snapshotPivotQuery(definedOptions({
    resource, rowField, columnField, valueField, aggregator, filters, meta,
  })));
  const ownerMatches = $derived(requestOwner?.provider === provider && requestOwner?.query === remoteQuery
    && requestOwner?.scope === scopeKey && requestOwner?.enabled === enabled && requestOwner?.retry === retryVersion
    && requestOwner?.permission === permissionProvider && requestOwner?.cache === cache
    && requestOwner?.cacheProviderKey === cache?.providerKey
    && requestOwner?.authScope === authScope && requestOwner?.tenantScope === tenantScope);
  $effect(() => {
    const activeProvider = provider;
    const query = remoteQuery;
    const scope = scopeKey;
    const allowed = enabled;
    const permission = permissionProvider;
    const activeCache = cache;
    const cacheProviderKey = activeCache?.providerKey;
    const activeAuthScope = authScope;
    const activeTenantScope = tenantScope;
    const retry = retryVersion;
    requestOwner = {
      provider: activeProvider, query, scope, enabled: allowed, retry, permission,
      cache: activeCache, cacheProviderKey, authScope: activeAuthScope, tenantScope: activeTenantScope,
    };
    remotePivot = undefined;
    remoteLoading = false;
    remoteError = undefined;
    remotePermissionDenied = false;
    if (!activeProvider) {
      return;
    }
    if (!allowed) return;
    if (!activeAuthScope.available) {
      remotePermissionDenied = true;
      return;
    }
    if (!query || typeof scope !== 'string' || !scope.trim()) {
      remoteError = 'invalidData';
      return;
    }
    const epoch = ++requestEpoch;
    const current = () => epoch === requestEpoch && ownerMatches && activeAuthScope.isCurrent()
      && activeTenantScope === tenantScope;
    const denied = {};
    remoteLoading = true;
    void Promise.resolve().then(async () => {
      if (!current()) return undefined;
      if (permission) {
        const result = await permission.can(definedOptions({
          resource: query.resource, action: 'show', meta: query.meta,
        }));
        if (!result.can) throw denied;
      }
      if (!current()) return undefined;
      const request = snapshotPivotQuery(query);
      if (!request) throw new Error('Invalid pivot query');
      const baseCacheKey = activeCache ? buildPivotCacheKey(request, scope, cacheProviderKey) : undefined;
      if (activeCache && !baseCacheKey) throw new Error('Invalid cache namespace');
      const cacheKey = baseCacheKey
        ? JSON.stringify([baseCacheKey, activeAuthScope.cacheKey, activeTenantScope ?? null]) : undefined;
      if (activeCache && cacheKey) {
        try {
          const cached = snapshotPlainData(await activeCache.get(cacheKey));
          if (!current()) return undefined;
          if (cached !== undefined && !decodePivotResult(cached).error) return cached;
        } catch { /* 缓存不可用时仍允许读取当前数据源。 */ }
      }
      if (!current()) return undefined;
      const value = await activeProvider.aggregate(request);
      if (!current()) return undefined;
      if (activeCache && cacheKey && !decodePivotResult(value).error) {
        try { await activeCache.set(cacheKey, snapshotPlainData(value)); }
        catch { /* 缓存写入失败不遮蔽有效聚合结果。 */ }
      }
      return value;
    }).then(value => {
      if (!current()) return;
      const decoded = decodePivotResult(value);
      if (decoded.error) {
        remotePivot = undefined;
        remoteError = decoded.error;
      } else {
        remotePivot = decoded;
      }
      remoteLoading = false;
    }).catch(cause => {
      if (!current()) return;
      remotePivot = undefined;
      remoteLoading = false;
      remotePermissionDenied = cause === denied;
      remoteError = cause === denied ? undefined : 'invalidData';
    });
    return () => { requestEpoch += 1; };
  });
  const emptyPivot = buildPivot([], { rowField: 'row', columnField: 'column', valueField: 'value' });
  const pivot: PivotResult = $derived(provider
    ? (enabled && ownerMatches ? remotePivot ?? emptyPivot : emptyPivot)
    : aggregateData !== undefined ? decodePivotResult(aggregateData)
    : buildPivot(loading || error ? [] : data, { rowField, columnField, valueField, aggregator }));
  const effectiveLoading = $derived(provider ? enabled && (!ownerMatches || remoteLoading || loading) : loading);
  const displayError = $derived(error || (provider && ownerMatches && enabled && remotePermissionDenied ? i18n.t('common.accessDenied') : '') || (provider && ownerMatches && enabled && remoteError ? i18n.t(`pivot.${remoteError}`) : '') || (pivot.error ? i18n.t(`pivot.${pivot.error}`) : ''));
  function display(value: number | null | undefined): string {
    return formatPivotValue(value, formatValue ?? (v => v.toLocaleString(i18n.locale, { maximumFractionDigits: 2 })));
  }
  const drillContext = $derived({
    pivot, query: remoteQuery, scope: scopeKey, handler: onDrillDown,
    ready: enabled && !effectiveLoading && !displayError && (!provider || ownerMatches),
  });
  let drillPending = $state.raw<object>();
  let drillError = $state.raw<object>();
  const canDrill = $derived(drillContext.ready && !!onDrillDown && !!remoteQuery
    && typeof scopeKey === 'string' && !!scopeKey.trim() && scopeKey.length <= 4000);

  let sortKey = $state<string | null>(null);
  let sortDir = $state<'asc' | 'desc' | null>(null);
  let scrollTop = $state(0);
  let collapsedGroups = $state<Set<string>>(new Set());

  const resolvedRowFields = $derived(
    rowFields && rowFields.length > 0 ? rowFields : [rowField],
  );
  const resolvedMeasures = $derived<MultiPivotMeasure[]>(
    measures && measures.length > 0
      ? measures.map((m) => ({
          key: m.key,
          label: m.label ?? m.key,
          aggregator: m.aggregator ?? aggregator,
        }))
      : [{ key: valueField, label: valueLabel, aggregator }],
  );
  const useMultiMode = $derived(
    !provider && aggregateData === undefined && !pivot.error && !loading && !error
      && (resolvedRowFields.length > 1 || resolvedMeasures.length > 1),
  );
  const multiModel = $derived(
    useMultiMode
      ? buildMultiPivotModel(data, resolvedRowFields, columnField, resolvedMeasures)
      : undefined,
  );

  function toggleSort(key: string) {
    if (sortKey !== key) {
      sortKey = key;
      sortDir = 'desc';
    } else if (sortDir === 'desc') {
      sortDir = 'asc';
    } else {
      sortKey = null;
      sortDir = null;
    }
  }

  function toggleGroup(groupKey: string) {
    const next = new Set(collapsedGroups);
    if (next.has(groupKey)) next.delete(groupKey);
    else next.add(groupKey);
    collapsedGroups = next;
  }

  const sortedSingleRows = $derived.by(() => {
    if (!sortKey || !sortDir) return pivot.rows;
    const key = sortKey;
    const factor = sortDir === 'asc' ? 1 : -1;
    return [...pivot.rows].sort((a, b) => {
      if (key === '__row__') return a.label.localeCompare(b.label) * factor;
      if (key === '__total__') {
        return ((pivot.rowTotals.get(a.key) ?? 0) - (pivot.rowTotals.get(b.key) ?? 0)) * factor;
      }
      const va = pivot.cells.get(a.key)?.get(key) ?? 0;
      const vb = pivot.cells.get(b.key)?.get(key) ?? 0;
      return (va - vb) * factor;
    });
  });

  const multiRows = $derived.by<MultiPivotRow[]>(() => {
    if (!multiModel) return [];
    const primaryMeasure = multiModel.measures[0]?.key ?? valueField;
    const list: MultiPivotRow[] = [];
    const groups = [...multiModel.groups];
    if (sortKey && sortDir) {
      const key = sortKey;
      const factor = sortDir === 'asc' ? 1 : -1;
      groups.sort((a, b) => {
        if (key === '__row__') return a.groupRow.label.localeCompare(b.groupRow.label) * factor;
        if (key === '__total__') {
          return ((a.groupRow.totals[primaryMeasure] ?? 0) - (b.groupRow.totals[primaryMeasure] ?? 0)) * factor;
        }
        return ((a.groupRow.cells[key]?.[primaryMeasure] ?? 0) - (b.groupRow.cells[key]?.[primaryMeasure] ?? 0)) * factor;
      });
    }
    const showGroupRows = collapsibleSubtotals && resolvedRowFields.length > 1;
    for (const g of groups) {
      if (showGroupRows) list.push(g.groupRow);
      if (!showGroupRows || !collapsedGroups.has(g.groupRow.groupKey)) {
        const leaves = [...g.leaves];
        if (sortKey && sortDir) {
          const key = sortKey;
          const factor = sortDir === 'asc' ? 1 : -1;
          leaves.sort((a, b) => {
            if (key === '__row__') return a.label.localeCompare(b.label) * factor;
            if (key === '__total__') {
              return ((a.totals[primaryMeasure] ?? 0) - (b.totals[primaryMeasure] ?? 0)) * factor;
            }
            return ((a.cells[key]?.[primaryMeasure] ?? 0) - (b.cells[key]?.[primaryMeasure] ?? 0)) * factor;
          });
        }
        list.push(...leaves);
      }
    }
    return list;
  });

  const activeRowCount = $derived(useMultiMode ? multiRows.length : sortedSingleRows.length);
  const isVirtualized = $derived(activeRowCount > virtualThreshold);
  const overscan = 6;
  const virtualWindow = $derived.by(() => {
    if (!isVirtualized) return { start: 0, end: activeRowCount, topPad: 0, bottomPad: 0 };
    const safeRowHeight = Math.max(24, rowHeight);
    const start = Math.max(0, Math.floor(scrollTop / safeRowHeight) - overscan);
    const count = Math.ceil(viewportHeight / safeRowHeight) + overscan * 2;
    const end = Math.min(activeRowCount, start + count);
    return {
      start,
      end,
      topPad: start * safeRowHeight,
      bottomPad: Math.max(0, (activeRowCount - end) * safeRowHeight),
    };
  });

  const visibleSingleRows = $derived(sortedSingleRows.slice(virtualWindow.start, virtualWindow.end));
  const visibleMultiRows = $derived(multiRows.slice(virtualWindow.start, virtualWindow.end));

  function buildExportTableRows(): (string | number)[][] {
    if (useMultiMode && multiModel) {
      const headers: (string | number)[] = [resolvedRowFields.join(' / ')];
      for (const col of multiModel.columns) {
        for (const m of multiModel.measures) {
          headers.push(multiModel.measures.length > 1 ? `${col} (${m.label})` : col);
        }
      }
      for (const m of multiModel.measures) {
        headers.push(multiModel.measures.length > 1 ? `${i18n.t('pivot.total')} (${m.label})` : i18n.t('pivot.total'));
      }
      const rows: (string | number)[][] = [headers];
      for (const row of multiRows) {
        const line: (string | number)[] = [row.label];
        for (const col of multiModel.columns) {
          for (const m of multiModel.measures) {
            line.push(row.cells[col]?.[m.key] ?? 0);
          }
        }
        for (const m of multiModel.measures) {
          line.push(row.totals[m.key] ?? 0);
        }
        rows.push(line);
      }
      return rows;
    }
    return buildSinglePivotExportRows(
      pivot,
      sortedSingleRows,
      `${rowLabel} \\ ${columnLabel}`,
      i18n.t('pivot.total'),
    );
  }

  function triggerDownload(blob: Blob, filename: string) {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

  function exportCsv() {
    const csvCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + buildExportTableRows().map((r) => r.map(csvCell).join(',')).join('\r\n');
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${exportFilename}.csv`);
  }

  function exportXlsx() {
    const [headerRow = [], ...bodyRows] = buildExportTableRows();
    const bytes = buildXlsxBytes(headerRow.map(String), bodyRows, 'PivotTable');
    triggerDownload(
      new Blob([bytes.buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `${exportFilename}.xlsx`,
    );
  }

  async function drillDown(context: typeof drillContext, rowKey: string, columnKey: string) {
    if (context !== drillContext || !canDrill || drillPending === context || !context.handler) return;
    const row = context.pivot.rows.find(item => item.key === rowKey);
    const column = context.pivot.columns.find(item => item.key === columnKey);
    if (!context.pivot.cells.get(rowKey)?.has(columnKey)) return;
    const input = buildPivotDrilldown(context.query, context.scope, row, column);
    if (!input) return;
    drillPending = context;
    drillError = undefined;
    try {
      await context.handler(input);
    } catch {
      if (context === drillContext) drillError = context;
    } finally {
      if (drillPending === context) drillPending = undefined;
    }
  }
</script>

<div aria-busy={effectiveLoading} class={cn('rounded-md border border-border bg-card p-4 shadow-xs text-xs space-y-3', className)}>
  <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/60">
    <div class="font-semibold text-foreground">
      {i18n.t('pivot.title')} <span class="text-muted-foreground font-normal">({resolvedRowFields.join(' / ')} × {columnLabel})</span>
    </div>
    <div class="flex items-center gap-2">
      <div class="text-muted-foreground">
        <strong class="text-primary">{i18n.t(`pivot.${aggregator}`)}</strong> ({resolvedMeasures.map((m) => m.label).join(' / ')})
      </div>
      {#if enableExport && !effectiveLoading && !displayError && activeRowCount > 0}
        <button
          type="button"
          data-pivot-export="csv"
          class="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
          onclick={exportCsv}
        >
          <Download class="h-3 w-3" aria-hidden="true" />
          <span>CSV</span>
        </button>
        <button
          type="button"
          data-pivot-export="xlsx"
          class="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
          onclick={exportXlsx}
        >
          <Download class="h-3 w-3" aria-hidden="true" />
          <span>XLSX</span>
        </button>
      {/if}
    </div>
  </div>

  {#if effectiveLoading}
    <div role="status">{i18n.t('common.loading')}</div>
  {:else if displayError}
    <div role="alert">{displayError}</div>
    {#if (error && onRetry) || (provider && enabled && remoteError)}
      <Button type="button" variant="ghost" size="sm" onclick={() => {
        if (error) onRetry?.();
        else retryVersion += 1;
      }}><RotateCw aria-hidden="true" />{i18n.t('common.retry')}</Button>
    {/if}
  {:else if activeRowCount === 0}
    <div role="status">{i18n.t('common.noData')}</div>
  {:else if useMultiMode && multiModel}
    <div
      class="overflow-auto rounded-lg border border-border/60"
      style={isVirtualized ? `max-height: ${viewportHeight}px; overflow-x: auto;` : 'overflow-x: auto;'}
      data-pivot-virtualized={isVirtualized ? 'true' : 'false'}
      onscroll={(e) => { scrollTop = e.currentTarget.scrollTop; }}
    >
      <table aria-label={ariaLabel ?? `${i18n.t('pivot.title')}: ${resolvedRowFields.join(' / ')} / ${columnLabel}`} class="w-full text-end border-collapse">
        <thead class="bg-muted/40 font-semibold text-muted-foreground border-b border-border/60 sticky top-0 z-10">
          <tr>
            <th scope="col" class="px-3 py-2.5 text-start bg-muted/60">
              <button type="button" data-pivot-sort="__row__" class="inline-flex items-center gap-1 hover:text-primary" onclick={() => toggleSort('__row__')}>
                <span>{resolvedRowFields.join(' / ')} \ {columnLabel}</span>
                {#if sortKey === '__row__' && sortDir === 'asc'}<ArrowUp class="h-3 w-3" aria-hidden="true" />{:else if sortKey === '__row__' && sortDir === 'desc'}<ArrowDown class="h-3 w-3" aria-hidden="true" />{:else}<ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />{/if}
              </button>
            </th>
            {#each multiModel.columns as col (col)}
              {#each multiModel.measures as m (m.key)}
                <th scope="col" class="px-3 py-2.5 font-semibold text-foreground">
                  <button type="button" data-pivot-sort={col} class="inline-flex items-center justify-end gap-1 hover:text-primary" onclick={() => toggleSort(col)}>
                    <span>{multiModel.measures.length > 1 ? `${col} · ${m.label}` : col}</span>
                    {#if sortKey === col && sortDir === 'asc'}<ArrowUp class="h-3 w-3" aria-hidden="true" />{:else if sortKey === col && sortDir === 'desc'}<ArrowDown class="h-3 w-3" aria-hidden="true" />{:else}<ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />{/if}
                  </button>
                </th>
              {/each}
            {/each}
            {#each multiModel.measures as m (m.key)}
              <th scope="col" class="px-3 py-2.5 bg-muted/60 font-semibold text-foreground">
                <button type="button" data-pivot-sort="__total__" class="inline-flex items-center justify-end gap-1 hover:text-primary" onclick={() => toggleSort('__total__')}>
                  <span>{multiModel.measures.length > 1 ? `${i18n.t('pivot.total')} · ${m.label}` : i18n.t('pivot.total')}</span>
                  {#if sortKey === '__total__' && sortDir === 'asc'}<ArrowUp class="h-3 w-3" aria-hidden="true" />{:else if sortKey === '__total__' && sortDir === 'desc'}<ArrowDown class="h-3 w-3" aria-hidden="true" />{:else}<ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />{/if}
                </button>
              </th>
            {/each}
          </tr>
        </thead>
        <tbody class="divide-y divide-border/40 font-mono tabular-nums">
          {#if virtualWindow.topPad > 0}
            <tr aria-hidden="true" style={`height: ${virtualWindow.topPad}px;`}>
              <td colspan={1 + multiModel.columns.length * multiModel.measures.length + multiModel.measures.length}></td>
            </tr>
          {/if}
          {#each visibleMultiRows as row (row.key)}
            {@const isGroup = row.kind === 'group'}
            {@const isCollapsed = collapsedGroups.has(row.groupKey)}
            <tr class={cn('hover:bg-muted/20 transition-colors', isGroup && cn('bg-muted/35 font-semibold', 'bg-[var(--svadmin-pivot-table-subtotal-bg,var(--svadmin-fill-1,var(--muted)))]'))} data-pivot-row-kind={row.kind}>
              <th scope="row" class={cn('px-3 py-2 text-start font-medium text-foreground bg-muted/20 font-sans', !isGroup && resolvedRowFields.length > 1 && 'ps-6')}>
                {#if isGroup}
                  <button
                    type="button"
                    data-pivot-toggle-group={row.groupKey}
                    aria-expanded={!isCollapsed}
                    class="inline-flex items-center gap-1 font-semibold hover:text-primary"
                    onclick={() => toggleGroup(row.groupKey)}
                  >
                    {#if isCollapsed}<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />{:else}<ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />{/if}
                    <span>{row.label}</span>
                    <span class="text-[10px] font-normal text-muted-foreground tabular-nums">({row.childCount})</span>
                  </button>
                {:else}
                  {row.label}
                {/if}
              </th>
              {#each multiModel.columns as col (col)}
                {#each multiModel.measures as m (m.key)}
                  {@const val = row.cells[col]?.[m.key]}
                  <td class={cn('px-3 py-2 tabular-nums', val === 0 ? 'text-muted-foreground/40' : 'text-foreground')}>{display(val)}</td>
                {/each}
              {/each}
              {#each multiModel.measures as m (m.key)}
                <td class="px-3 py-2 font-semibold text-foreground bg-muted/20 tabular-nums">{display(row.totals[m.key])}</td>
              {/each}
            </tr>
          {/each}
          {#if virtualWindow.bottomPad > 0}
            <tr aria-hidden="true" style={`height: ${virtualWindow.bottomPad}px;`}>
              <td colspan={1 + multiModel.columns.length * multiModel.measures.length + multiModel.measures.length}></td>
            </tr>
          {/if}
        </tbody>
        <tfoot class="bg-muted/60 font-semibold font-mono tabular-nums border-t-2 border-border text-foreground">
          <tr>
            <th scope="row" class="px-3 py-2.5 text-start font-sans">{i18n.t('pivot.grandTotal')}</th>
            {#each multiModel.columns as col (col)}
              {#each multiModel.measures as m (m.key)}
                <td class="px-3 py-2.5 tabular-nums">{display(multiModel.colTotals[col]?.[m.key])}</td>
              {/each}
            {/each}
            {#each multiModel.measures as m (m.key)}
              <td class="px-3 py-2.5 text-primary tabular-nums">{display(multiModel.grandTotals[m.key])}</td>
            {/each}
          </tr>
        </tfoot>
      </table>
    </div>
  {:else}
  {@const context = drillContext}
  {#if drillError === context}<p role="alert">{i18n.t('pivot.drilldownFailed')}</p>{/if}
  <div
    class="overflow-auto rounded-lg border border-border/60"
    style={isVirtualized ? `max-height: ${viewportHeight}px; overflow-x: auto;` : 'overflow-x: auto;'}
    data-pivot-virtualized={isVirtualized ? 'true' : 'false'}
    onscroll={(e) => { scrollTop = e.currentTarget.scrollTop; }}
  >
    <table aria-label={ariaLabel ?? `${i18n.t('pivot.title')}: ${rowLabel} / ${columnLabel} / ${valueLabel}`} class="w-full text-end border-collapse">
      <thead class="bg-muted/40 font-semibold text-muted-foreground border-b border-border/60">
        <tr>
          <th scope="col" class="px-3 py-2.5 text-start bg-muted/60">
            <button type="button" data-pivot-sort="__row__" class="inline-flex items-center gap-1 hover:text-primary" onclick={() => toggleSort('__row__')}>
              <span>{rowLabel} \ {columnLabel}</span>
              {#if sortKey === '__row__' && sortDir === 'asc'}<ArrowUp class="h-3 w-3" aria-hidden="true" />{:else if sortKey === '__row__' && sortDir === 'desc'}<ArrowDown class="h-3 w-3" aria-hidden="true" />{:else}<ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />{/if}
            </button>
          </th>
          {#each pivot.columns as col (col.key)}
            <th scope="col" class="px-3 py-2.5 font-semibold text-foreground">
              <button type="button" data-pivot-sort={col.key} class="inline-flex items-center justify-end gap-1 hover:text-primary" onclick={() => toggleSort(col.key)}>
                <span>{col.label}</span>
                {#if sortKey === col.key && sortDir === 'asc'}<ArrowUp class="h-3 w-3" aria-hidden="true" />{:else if sortKey === col.key && sortDir === 'desc'}<ArrowDown class="h-3 w-3" aria-hidden="true" />{:else}<ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />{/if}
              </button>
            </th>
          {/each}
          <th scope="col" class="px-3 py-2.5 bg-muted/60 font-semibold text-foreground">
            <button type="button" data-pivot-sort="__total__" class="inline-flex items-center justify-end gap-1 hover:text-primary" onclick={() => toggleSort('__total__')}>
              <span>{i18n.t('pivot.total')}</span>
              {#if sortKey === '__total__' && sortDir === 'asc'}<ArrowUp class="h-3 w-3" aria-hidden="true" />{:else if sortKey === '__total__' && sortDir === 'desc'}<ArrowDown class="h-3 w-3" aria-hidden="true" />{:else}<ArrowUpDown class="h-3 w-3 opacity-50" aria-hidden="true" />{/if}
            </button>
          </th>
        </tr>
      </thead>
      <tbody class="divide-y divide-border/40 font-mono tabular-nums">
        {#if virtualWindow.topPad > 0}
          <tr aria-hidden="true" style={`height: ${virtualWindow.topPad}px;`}>
            <td colspan={pivot.columns.length + 2}></td>
          </tr>
        {/if}
        {#each visibleSingleRows as row (row.key)}
          <tr class="hover:bg-muted/20 transition-colors">
            <th scope="row" class="px-3 py-2 text-start font-medium text-foreground bg-muted/20 font-sans">{row.label}</th>
            {#each pivot.columns as col (col.key)}
              {@const val = pivot.cells.get(row.key)?.get(col.key)}
              <td class={cn('px-3 py-2 tabular-nums', val === 0 ? 'text-muted-foreground/40' : 'text-foreground')}>
                {#if canDrill && pivot.cells.get(row.key)?.has(col.key)}
                  <button type="button" class="font-mono tabular-nums" onclick={() => drillDown(context, row.key, col.key)}
                    disabled={drillPending === context} aria-busy={drillPending === context}
                    aria-label={`${i18n.t('pivot.drilldown')}: ${row.label} / ${col.label}`}>
                    {display(val)}
                  </button>
                {:else}
                  {display(val)}
                {/if}
              </td>
            {/each}
            <td class="px-3 py-2 font-semibold text-foreground bg-muted/20 tabular-nums">
              {display(pivot.rowTotals.get(row.key))}
            </td>
          </tr>
        {/each}
        {#if virtualWindow.bottomPad > 0}
          <tr aria-hidden="true" style={`height: ${virtualWindow.bottomPad}px;`}>
            <td colspan={pivot.columns.length + 2}></td>
          </tr>
        {/if}
      </tbody>
      <tfoot class="bg-muted/60 font-semibold font-mono tabular-nums border-t-2 border-border text-foreground">
        <tr>
          <th scope="row" class="px-3 py-2.5 text-start font-sans">{i18n.t('pivot.grandTotal')}</th>
          {#each pivot.columns as col (col.key)}
            <td class="px-3 py-2.5 tabular-nums">{display(pivot.columnTotals.get(col.key))}</td>
          {/each}
          <td class="px-3 py-2.5 text-primary tabular-nums">{display(pivot.grandTotal)}</td>
        </tr>
      </tfoot>
    </table>
  </div>
  {/if}
</div>
