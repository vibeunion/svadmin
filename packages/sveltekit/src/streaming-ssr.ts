/**
 * SvelteKit 3 流式 SSR 数据注水辅助模块（无 `./ssr` 运行时反向依赖，避免循环引用）。
 */
import { HttpError } from '@svadmin/core/contracts';
import type {
  AdminDehydratedQuery,
  AdminSsrState,
  CreateAdminLayoutServerLoadOptions,
  QueryClientHydrator,
} from './ssr';
import type { SvelteKitCookieReader } from './ssr-helpers';

export type StreamedQueryEnvelope<TData = unknown> =
  | {
      readonly ok: true;
      readonly key: string;
      readonly queryKey: readonly unknown[];
      readonly data: TData;
      readonly updatedAt: number;
    }
  | {
      readonly ok: false;
      readonly key: string;
      readonly queryKey: readonly unknown[];
      readonly error: string;
      readonly status?: number;
    };

export interface StreamedQueryTask<TEvent = unknown, TData = unknown> {
  readonly key: string;
  readonly queryKey: readonly unknown[];
  readonly load: (event: TEvent) => Promise<TData>;
}

export interface StreamingAdminLoadOptions<
  TEvent extends {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
    locals?: object;
  } = {
    cookies: SvelteKitCookieReader;
    request?: { headers?: { get: (name: string) => string | null } };
    locals?: object;
  },
> extends CreateAdminLayoutServerLoadOptions<TEvent> {
  readonly streamedQueries?: readonly StreamedQueryTask<TEvent>[];
  readonly now?: () => number;
}

export interface StreamingAdminPageData extends AdminSsrState {
  readonly streamed: Record<string, Promise<StreamedQueryEnvelope>>;
}

export interface HydrateStreamedSummary {
  readonly hydratedKeys: string[];
  readonly failedKeys: string[];
}

function toFailureEnvelope(
  key: string,
  queryKey: readonly unknown[],
  error: unknown,
): StreamedQueryEnvelope<never> {
  const status = error instanceof HttpError ? error.statusCode : undefined;
  return {
    ok: false,
    key,
    queryKey,
    error: error instanceof Error ? error.message : String(error),
    ...(status !== undefined ? { status } : {}),
  };
}

/** 构造错误隔离的流式 Promise 映射，供 `createStreamingAdminLoad` 附加到首屏脱水状态中。 */
export function buildStreamedQueryMap<TEvent>(
  event: TEvent,
  tasks: readonly StreamedQueryTask<TEvent>[],
  now: () => number = () => Date.now(),
): Record<string, Promise<StreamedQueryEnvelope>> {
  const streamed: Record<string, Promise<StreamedQueryEnvelope>> = {};
  for (const task of tasks) {
    streamed[task.key] = Promise.resolve()
      .then(async () => ({
        ok: true as const,
        key: task.key,
        queryKey: task.queryKey,
        data: await task.load(event),
        updatedAt: now(),
      }))
      .catch((error: unknown) => toFailureEnvelope(task.key, task.queryKey, error));
  }
  return streamed;
}

/**
 * 在浏览器端渐进式消费 `streamed` Promise 并按到达顺序写入 `QueryClient` 缓存。
 * 单个流失败仅触发 `onStreamError`，不阻断其他分片注水。
 */
export async function hydrateStreamedAdminQueries(
  streamed: Readonly<Record<string, Promise<StreamedQueryEnvelope>>>,
  queryClient: QueryClientHydrator,
  options: {
    readonly onStreamError?: (failure: Extract<StreamedQueryEnvelope, { readonly ok: false }>) => void;
    readonly onStreamHydrated?: (query: AdminDehydratedQuery & { readonly key: string }) => void;
  } = {},
): Promise<HydrateStreamedSummary> {
  const hydratedKeys: string[] = [];
  const failedKeys: string[] = [];

  await Promise.all(
    Object.entries(streamed).map(async ([key, promise]) => {
      let envelope: StreamedQueryEnvelope;
      try {
        envelope = await promise;
      } catch (error) {
        envelope = toFailureEnvelope(key, [key], error);
      }
      if (!envelope.ok) {
        failedKeys.push(key);
        options.onStreamError?.(envelope);
        return;
      }
      queryClient.setQueryData(envelope.queryKey, envelope.data, { updatedAt: envelope.updatedAt });
      hydratedKeys.push(key);
      options.onStreamHydrated?.({
        key: envelope.key,
        queryKey: envelope.queryKey,
        data: envelope.data,
        updatedAt: envelope.updatedAt,
      });
    }),
  );

  hydratedKeys.sort();
  failedKeys.sort();
  return { hydratedKeys, failedKeys };
}
