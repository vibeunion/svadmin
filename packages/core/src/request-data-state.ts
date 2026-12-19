export type BlockingRequestDataState =
  | 'loading'
  | 'empty'
  | 'filtered-empty'
  | 'error'
  | 'forbidden';

export type RequestDataStateKind = BlockingRequestDataState | 'refreshing';

export interface RequestStateLike<TData = unknown> {
  readonly data: TData | undefined;
  readonly loading?: boolean;
  readonly initialLoading?: boolean;
  readonly refreshing?: boolean;
  readonly error?: unknown;
}

export interface ResolveDataStateOptions<TData = unknown> {
  /** Custom emptiness predicate. Defaults to treating `null` and zero-length arrays as empty. */
  isEmpty?: (data: TData) => boolean;
  /** When true, empty data resolves to `'filtered-empty'` instead of `'empty'`. */
  hasActiveFilters?: boolean;
  /** Custom 403/permission error classifier. Defaults to checking HTTP `status`/`statusCode === 403` or `code === 'FORBIDDEN'`. */
  isForbidden?: (error: unknown) => boolean;
}

export interface ResolvedRequestDataState {
  /**
   * Non-null only when the content region should render a blocking `<DataState state={blocking} />`.
   * Stays `null` while previous non-empty data is mounted during background revalidation.
   */
  readonly blocking: BlockingRequestDataState | null;
  /**
   * True when existing data remains mounted while a background request is in flight.
   * Pair with `<DataState state="refreshing" />` in section or card headers.
   */
  readonly refreshing: boolean;
  /** Combined state value (`blocking ?? (refreshing ? 'refreshing' : null)`). */
  readonly state: RequestDataStateKind | null;
}

function defaultIsDataEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function defaultIsForbiddenError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as Record<string, unknown>;
  if (record['status'] === 403 || record['statusCode'] === 403) return true;
  const code = record['code'];
  if (typeof code === 'string' && code.toUpperCase() === 'FORBIDDEN') return true;
  const tag = record['_tag'];
  return typeof tag === 'string' && tag === 'ForbiddenError';
}

/**
 * Maps any `useRequest` (or reactive query) snapshot into non-flickering
 * blocking vs. background-refreshing states aligned with `@svadmin/ui`'s `<DataState>`.
 */
export function resolveDataState<TData>(
  request: RequestStateLike<TData>,
  options: ResolveDataStateOptions<TData> = {},
): ResolvedRequestDataState {
  const hasData = request.data !== undefined;
  const rawLoading = Boolean(
    request.loading ?? request.initialLoading ?? request.refreshing,
  );
  const initialLoading =
    request.initialLoading !== undefined
      ? Boolean(request.initialLoading)
      : rawLoading && !hasData;
  const refreshing =
    request.refreshing !== undefined
      ? Boolean(request.refreshing)
      : rawLoading && hasData;
  const hasError = request.error !== undefined && request.error !== null;
  const isForbidden = options.isForbidden ?? defaultIsForbiddenError;

  if (!hasData) {
    if (initialLoading) {
      return { blocking: 'loading', refreshing: false, state: 'loading' };
    }
    if (hasError) {
      const kind: BlockingRequestDataState = isForbidden(request.error)
        ? 'forbidden'
        : 'error';
      return { blocking: kind, refreshing: false, state: kind };
    }
    const emptyKind: BlockingRequestDataState = options.hasActiveFilters
      ? 'filtered-empty'
      : 'empty';
    return { blocking: emptyKind, refreshing: false, state: emptyKind };
  }

  const currentData = request.data as TData;
  const empty = options.isEmpty
    ? options.isEmpty(currentData)
    : defaultIsDataEmpty(currentData);

  if (empty) {
    if (!refreshing && hasError) {
      const kind: BlockingRequestDataState = isForbidden(request.error)
        ? 'forbidden'
        : 'error';
      return { blocking: kind, refreshing: false, state: kind };
    }
    const emptyKind: BlockingRequestDataState = options.hasActiveFilters
      ? 'filtered-empty'
      : 'empty';
    return {
      blocking: emptyKind,
      refreshing,
      state: refreshing ? 'refreshing' : emptyKind,
    };
  }

  return {
    blocking: null,
    refreshing,
    state: refreshing ? 'refreshing' : null,
  };
}
