import { parseQueryKey } from '@svadmin/core';
import {
  buildSelfHealingReport,
  captureRuntimeError,
  redactDevtoolsRecord,
  type DevtoolsDiagnostic,
  type SelfHealingIssue,
} from '@svadmin/devtools';
import type { QueryClient } from '@tanstack/svelte-query';

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export type DiagnosticSource =
  | 'window-error'
  | 'unhandled-rejection'
  | 'query-cache'
  | 'mutation-cache'
  | 'hydration'
  | 'self-healing';

export type RemediationActionKind =
  | 'retry-query'
  | 'clear-stale-cache'
  | 'clear-mutations'
  | 'reset-errors';

export interface RuntimeDiagnosticEntry {
  readonly id: string;
  readonly timestamp: number;
  readonly source: DiagnosticSource;
  readonly severity: DiagnosticSeverity;
  readonly code: string;
  readonly category: SelfHealingIssue['category'] | 'CACHE_STALE' | 'HYDRATION_MISMATCH' | 'SELF_HEALED';
  readonly message: string;
  readonly remediationHint: string;
  readonly remediationAction?: RemediationActionKind;
  readonly provider?: string;
  readonly resource?: string;
  readonly operation?: string;
  readonly queryHash?: string;
  readonly resolved: boolean;
}

export interface FailedCacheEntry {
  readonly id: string;
  readonly kind: 'query' | 'mutation';
  readonly provider: string;
  readonly resource: string;
  readonly operation: string;
  readonly message: string;
  readonly failureCount: number;
  readonly updatedAt: number;
  readonly remediationHint: string;
  readonly queryHash?: string;
  readonly queryKey?: readonly unknown[];
}

export interface RecordErrorContext {
  source?: DiagnosticSource;
  severity?: DiagnosticSeverity;
  code?: string;
  provider?: string;
  resource?: string;
  operation?: string;
  queryHash?: string;
  remediationAction?: RemediationActionKind;
}

export interface AttachDiagnosticsOptions {
  queryClient?: QueryClient | null;
  targetWindow?: Window | null;
}

const MAX_DIAGNOSTIC_ENTRIES = 80;

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message || error.name || 'Runtime error';
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Unknown runtime error';
}

function classifyQuerySummary(queryKey: readonly unknown[]): {
  provider: string;
  resource: string;
  operation: string;
} {
  const descriptor = parseQueryKey(queryKey);
  if (!descriptor) {
    return { provider: 'unknown', resource: '[custom]', operation: 'query' };
  }
  return {
    provider: descriptor.provider,
    resource: descriptor.kind === 'custom' ? '[custom]' : (descriptor.resource ?? '—'),
    operation: `${descriptor.kind}:${descriptor.action ?? 'call'}`,
  };
}

function buildHintForError(
  error: unknown,
  context: RecordErrorContext,
): {
  diagnostic: DevtoolsDiagnostic;
  category: RuntimeDiagnosticEntry['category'];
  remediationHint: string;
  remediationAction: RemediationActionKind;
} {
  const diagnostic = captureRuntimeError(error, {
    source: 'frontend',
    ...(context.resource !== undefined ? { resource: context.resource } : {}),
    ...(context.operation !== undefined ? { operation: context.operation } : {}),
  });
  const fixKind = diagnostic.fix?.kind;
  const category: RuntimeDiagnosticEntry['category'] =
    fixKind === 'PERMISSION_DENIED' ||
    fixKind === 'SCHEMA_MISMATCH' ||
    fixKind === 'NETWORK_ERROR' ||
    fixKind === 'RUNTIME_EXCEPTION'
      ? fixKind
      : 'RUNTIME_EXCEPTION';
  const suggested = diagnostic.fix?.input?.['suggestedAction'];
  const remediationHint =
    typeof suggested === 'string' && suggested.length > 0
      ? suggested
      : 'Inspect runtime diagnostics or retry the failed operation.';
  const remediationAction: RemediationActionKind =
    context.remediationAction ??
    (context.source === 'query-cache'
      ? 'retry-query'
      : context.source === 'mutation-cache'
        ? 'clear-mutations'
        : 'reset-errors');

  return { diagnostic, category, remediationHint, remediationAction };
}

export class DevtoolsDiagnosticsController {
  entries = $state.raw<RuntimeDiagnosticEntry[]>([]);
  failedQueries = $state.raw<FailedCacheEntry[]>([]);
  failedMutations = $state.raw<FailedCacheEntry[]>([]);
  staleQueryCount = $state(0);
  lastHealedAt = $state<number | null>(null);
  lastHealingSummary = $state<string | null>(null);

  #seq = 0;
  #queryClient: QueryClient | null = null;
  #cleanup: (() => void) | null = null;
  #seenFailureKeys = new Set<string>();

  readonly errorCount = $derived(
    this.entries.filter((entry) => entry.severity === 'error' && !entry.resolved).length +
      this.failedQueries.length +
      this.failedMutations.length,
  );

  readonly warningCount = $derived(
    this.entries.filter((entry) => entry.severity === 'warning' && !entry.resolved).length +
      (this.staleQueryCount > 0 ? 1 : 0),
  );

  attach(options: AttachDiagnosticsOptions = {}): () => void {
    this.destroy();

    const queryClient = options.queryClient ?? null;
    const targetWindow =
      options.targetWindow !== undefined
        ? options.targetWindow
        : typeof window !== 'undefined'
          ? window
          : null;

    this.#queryClient = queryClient;
    const cleanups: Array<() => void> = [];

    if (targetWindow && typeof targetWindow.addEventListener === 'function') {
      const handleError = (event: ErrorEvent) => {
        const err = event.error ?? event.message ?? 'Uncaught window error';
        this.recordError(err, {
          source: 'window-error',
          code: 'window.error',
        });
      };

      const handleRejection = (event: PromiseRejectionEvent) => {
        this.recordError(event.reason ?? 'Unhandled promise rejection', {
          source: 'unhandled-rejection',
          code: 'promise.unhandled_rejection',
        });
      };

      targetWindow.addEventListener('error', handleError);
      targetWindow.addEventListener('unhandledrejection', handleRejection);
      cleanups.push(() => {
        targetWindow.removeEventListener('error', handleError);
        targetWindow.removeEventListener('unhandledrejection', handleRejection);
      });
    }

    if (queryClient) {
      this.syncCacheState();

      const unsubQuery = queryClient.getQueryCache().subscribe((event) => {
        if (event.type.startsWith('observer')) return;
        this.syncCacheState();
      });
      cleanups.push(unsubQuery);

      const unsubMutation = queryClient.getMutationCache().subscribe((event) => {
        if (event.type.startsWith('observer')) return;
        this.syncCacheState();
      });
      cleanups.push(unsubMutation);
    }

    this.#cleanup = () => {
      for (const dispose of cleanups) dispose();
      this.#cleanup = null;
      this.#queryClient = null;
    };

    return () => {
      this.destroy();
    };
  }

  destroy(): void {
    this.#cleanup?.();
  }

  recordError(error: unknown, context: RecordErrorContext = {}): RuntimeDiagnosticEntry {
    const source = context.source ?? 'self-healing';
    const severity = context.severity ?? 'error';
    const { diagnostic, category, remediationHint, remediationAction } = buildHintForError(
      error,
      context,
    );

    this.#seq += 1;
    const entry: RuntimeDiagnosticEntry = {
      id: `diag-${this.#seq}`,
      timestamp: Date.now(),
      source,
      severity,
      code: context.code ?? diagnostic.code,
      category,
      message: extractErrorMessage(error),
      remediationHint,
      remediationAction,
      ...(context.provider !== undefined ? { provider: context.provider } : {}),
      ...(context.resource !== undefined ? { resource: context.resource } : {}),
      ...(context.operation !== undefined ? { operation: context.operation } : {}),
      ...(context.queryHash !== undefined ? { queryHash: context.queryHash } : {}),
      resolved: false,
    };

    this.entries = [entry, ...this.entries].slice(0, MAX_DIAGNOSTIC_ENTRIES);
    return entry;
  }

  recordHydrationMismatch(message: string, resource?: string): RuntimeDiagnosticEntry {
    this.#seq += 1;
    const entry: RuntimeDiagnosticEntry = {
      id: `diag-${this.#seq}`,
      timestamp: Date.now(),
      source: 'hydration',
      severity: 'warning',
      code: 'hydration.mismatch',
      category: 'HYDRATION_MISMATCH',
      message,
      remediationHint:
        'Ensure SSR and client initial state match or reset stale query cache before re-hydrating.',
      remediationAction: 'clear-stale-cache',
      ...(resource !== undefined ? { resource } : {}),
      resolved: false,
    };
    this.entries = [entry, ...this.entries].slice(0, MAX_DIAGNOSTIC_ENTRIES);
    return entry;
  }

  syncCacheState(): void {
    if (!this.#queryClient) {
      this.failedQueries = [];
      this.failedMutations = [];
      this.staleQueryCount = 0;
      return;
    }

    const queries = this.#queryClient.getQueryCache().getAll();
    const mutations = this.#queryClient.getMutationCache().getAll();

    let staleCount = 0;
    const nextFailedQueries: FailedCacheEntry[] = [];

    for (const query of queries) {
      if (query.isStale()) staleCount += 1;
      if (query.state.status === 'error') {
        const summary = classifyQuerySummary(query.queryKey);
        const msg = extractErrorMessage(query.state.error);
        const { remediationHint } = buildHintForError(query.state.error ?? msg, {
          source: 'query-cache',
          provider: summary.provider,
          resource: summary.resource,
          operation: summary.operation,
          queryHash: query.queryHash,
        });
        const failureKey = `q:${query.queryHash}:${query.state.errorUpdatedAt}`;
        if (!this.#seenFailureKeys.has(failureKey)) {
          this.#seenFailureKeys.add(failureKey);
          this.recordError(query.state.error ?? msg, {
            source: 'query-cache',
            code: 'query.error',
            provider: summary.provider,
            resource: summary.resource,
            operation: summary.operation,
            queryHash: query.queryHash,
            remediationAction: 'retry-query',
          });
        }
        nextFailedQueries.push({
          id: query.queryHash,
          kind: 'query',
          provider: summary.provider,
          resource: summary.resource,
          operation: summary.operation,
          message: msg,
          failureCount: query.state.fetchFailureCount,
          updatedAt: query.state.errorUpdatedAt || Date.now(),
          remediationHint,
          queryHash: query.queryHash,
          queryKey: query.queryKey,
        });
      }
    }

    const nextFailedMutations: FailedCacheEntry[] = [];
    for (let index = 0; index < mutations.length; index += 1) {
      const mutation = mutations[index];
      if (!mutation || mutation.state.status !== 'error') continue;
      const msg = extractErrorMessage(mutation.state.error);
      const id = `mutation:${mutation.mutationId ?? index}`;
      const { remediationHint } = buildHintForError(mutation.state.error ?? msg, {
        source: 'mutation-cache',
      });
      const failureKey = `m:${id}:${mutation.state.submittedAt}`;
      if (!this.#seenFailureKeys.has(failureKey)) {
        this.#seenFailureKeys.add(failureKey);
        this.recordError(mutation.state.error ?? msg, {
          source: 'mutation-cache',
          code: 'mutation.error',
          provider: 'mutation',
          resource: '[mutation]',
          operation: 'mutation',
          remediationAction: 'clear-mutations',
        });
      }
      nextFailedMutations.push({
        id,
        kind: 'mutation',
        provider: 'mutation',
        resource: '[mutation]',
        operation: 'mutation',
        message: msg,
        failureCount: mutation.state.failureCount,
        updatedAt: mutation.state.submittedAt || Date.now(),
        remediationHint,
      });
    }

    this.staleQueryCount = staleCount;
    this.failedQueries = nextFailedQueries;
    this.failedMutations = nextFailedMutations;
  }

  async retryFailedQuery(queryHash?: string): Promise<number> {
    if (!this.#queryClient) return 0;
    const targets = queryHash
      ? this.failedQueries.filter((item) => item.queryHash === queryHash)
      : this.failedQueries;
    if (targets.length === 0) return 0;

    let retried = 0;
    for (const target of targets) {
      if (!target.queryKey) continue;
      retried += 1;
      try {
        await this.#queryClient.refetchQueries({ queryKey: target.queryKey });
      } catch {
        // Error state remains reflected in QueryCache after refetch failure.
      }
    }

    this.syncCacheState();
    this.#recordSelfHealingAction(
      `Retried ${retried} failed query operation(s).`,
      'self_healing.retry_query',
    );
    return retried;
  }

  async clearStaleCache(): Promise<number> {
    if (!this.#queryClient) return 0;
    const staleQueries = this.#queryClient
      .getQueryCache()
      .getAll()
      .filter((query) => query.isStale());

    for (const query of staleQueries) {
      this.#queryClient.removeQueries({ queryKey: query.queryKey });
    }

    this.syncCacheState();
    if (staleQueries.length > 0) {
      this.#recordSelfHealingAction(
        `Cleared ${staleQueries.length} stale cached query entry(ies).`,
        'self_healing.clear_stale_cache',
      );
    }
    return staleQueries.length;
  }

  clearFailedMutations(): number {
    if (!this.#queryClient) return 0;
    const count = this.failedMutations.length;
    this.#queryClient.getMutationCache().clear();
    this.syncCacheState();
    if (count > 0) {
      this.#recordSelfHealingAction(
        `Cleared ${count} failed mutation entry(ies) from MutationCache.`,
        'self_healing.clear_mutations',
      );
    }
    return count;
  }

  resetErrorState(): void {
    this.entries = [];
    this.#seenFailureKeys.clear();
    if (this.#queryClient) {
      const erroredQueries = this.#queryClient
        .getQueryCache()
        .getAll()
        .filter((query) => query.state.status === 'error');
      for (const query of erroredQueries) {
        this.#queryClient.removeQueries({ queryKey: query.queryKey });
      }
      if (this.failedMutations.length > 0) {
        this.#queryClient.getMutationCache().clear();
      }
      this.syncCacheState();
    } else {
      this.failedQueries = [];
      this.failedMutations = [];
    }
    this.lastHealedAt = Date.now();
    this.lastHealingSummary = 'Reset runtime diagnostic and cache error state.';
  }

  resolveEntry(id: string): void {
    this.entries = this.entries.map((entry) =>
      entry.id === id ? { ...entry, resolved: true } : entry,
    );
  }

  toDiagnosticJson(extraDiagnostics: readonly DevtoolsDiagnostic[] = []): string {
    const runtimeAsDevtools: DevtoolsDiagnostic[] = this.entries
      .filter((entry) => entry.severity === 'error' && !entry.resolved)
      .map((entry) => ({
        code: entry.code,
        source: 'frontend',
        severity: 'error',
        message: entry.message,
        fix: {
          kind: entry.category,
          safe: entry.remediationAction === 'retry-query',
          input: {
            suggestedAction: entry.remediationHint,
            ...(entry.resource ? { resource: entry.resource } : {}),
            ...(entry.operation ? { operation: entry.operation } : {}),
          },
        },
      }));

    const combinedDiagnostics = [...extraDiagnostics, ...runtimeAsDevtools];
    const report = buildSelfHealingReport(combinedDiagnostics);

    const payload = redactDevtoolsRecord({
      generatedAt: new Date().toISOString(),
      summary: {
        errorCount: this.errorCount,
        warningCount: this.warningCount,
        staleQueryCount: this.staleQueryCount,
        failedQueryCount: this.failedQueries.length,
        failedMutationCount: this.failedMutations.length,
        lastHealedAt: this.lastHealedAt,
      },
      failedQueries: this.failedQueries.map((item) => ({
        provider: item.provider,
        resource: item.resource,
        operation: item.operation,
        message: item.message,
        failureCount: item.failureCount,
        remediationHint: item.remediationHint,
      })),
      failedMutations: this.failedMutations.map((item) => ({
        id: item.id,
        message: item.message,
        failureCount: item.failureCount,
        remediationHint: item.remediationHint,
      })),
      entries: this.entries.map((entry) => ({
        id: entry.id,
        timestamp: entry.timestamp,
        source: entry.source,
        severity: entry.severity,
        code: entry.code,
        category: entry.category,
        message: entry.message,
        remediationHint: entry.remediationHint,
        resolved: entry.resolved,
        ...(entry.provider ? { provider: entry.provider } : {}),
        ...(entry.resource ? { resource: entry.resource } : {}),
        ...(entry.operation ? { operation: entry.operation } : {}),
      })),
      selfHealingReport: report,
    });

    return JSON.stringify(payload, null, 2);
  }

  #recordSelfHealingAction(message: string, code: string): void {
    this.#seq += 1;
    const now = Date.now();
    this.lastHealedAt = now;
    this.lastHealingSummary = message;
    const entry: RuntimeDiagnosticEntry = {
      id: `diag-${this.#seq}`,
      timestamp: now,
      source: 'self-healing',
      severity: 'info',
      code,
      category: 'SELF_HEALED',
      message,
      remediationHint: 'Action completed.',
      resolved: true,
    };
    this.entries = [entry, ...this.entries].slice(0, MAX_DIAGNOSTIC_ENTRIES);
  }
}

export function createDevtoolsDiagnosticsController(): DevtoolsDiagnosticsController {
  return new DevtoolsDiagnosticsController();
}
