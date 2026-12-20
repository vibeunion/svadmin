import { invalidateRequestCache } from '@svadmin/core/request-cache';
import {
  createAdminSurfaceActionBridge,
  type AdminSurfaceActionBridge,
  type AdminSurfaceActionBridgeOptions,
  type GenerativeActionOrigin,
  type GenerativeActionOutcome,
  type GenerativeAdminOperation,
} from './action-loop.js';

/**
 * 零配置“生成式管理后台双向闭环（Generative Admin Live Loop）”编排器。
 *
 * 把 `CopilotPanel` / `SurfaceRenderer` 的受控写操作（`createAdminSurfaceActionBridge` 权限检查 + 人工确认门禁 + 审计）
 * 与宿主当前打开的 `<AutoTable>` / `<ShowPage>` / `useRequest` SWR 缓存（`invalidateRequestCache`）
 * 及 TanStack Query / 实时面板刷新无缝打通。
 */

export interface QueryClientInvalidatorLike {
  invalidateQueries(filters?: { readonly queryKey?: readonly unknown[] }): Promise<unknown> | unknown;
}

export interface ResourceMutationRefreshEvent {
  readonly resource: string;
  readonly kind: 'create' | 'update' | 'delete';
  readonly recordId?: string | number;
  readonly invalidatedCacheKeys: readonly string[];
  readonly origin: GenerativeActionOrigin;
}

export interface CreateGenerativeAdminLoopOptions extends AdminSurfaceActionBridgeOptions {
  /** 可选 TanStack Query Client：写操作成功后自动按资源键失效宿主列表与详情查询。 */
  readonly queryClient?: QueryClientInvalidatorLike | null;
  /** 自定义缓存键匹配规则；默认同时匹配包含资源名段落的 `useRequest` SWR 缓存键并触发后台静默重验证。 */
  readonly cacheKeyMatcher?: (resource: string) => (key: string) => boolean;
  /** 宿主自定义刷新监听（例如联动刷新挂载中的 `SurfaceRenderer.refresh()`）。 */
  readonly onResourceRefreshed?: (event: ResourceMutationRefreshEvent) => void;
}

export interface GenerativeAdminLoop extends AdminSurfaceActionBridge {
  /** 手动触发指定资源的跨栈缓存失效与静默重查。 */
  invalidateResource(resource: string): readonly string[];
}

export function defaultResourceCacheMatcher(resource: string): (key: string) => boolean {
  const escaped = resource.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const boundaryRe = new RegExp(`(?:^|[:/_-])${escaped}(?:$|[:/_?#-])`, 'u');
  return (key: string) => key === resource || boundaryRe.test(key);
}

export function createGenerativeAdminLoop(
  options: CreateGenerativeAdminLoopOptions,
): GenerativeAdminLoop {
  const bridge = createAdminSurfaceActionBridge(options);
  const buildMatcher = options.cacheKeyMatcher ?? defaultResourceCacheMatcher;

  function invalidateResource(resource: string): readonly string[] {
    const invalidated = invalidateRequestCache(buildMatcher(resource), {
      evict: true,
      revalidate: true,
    });
    if (options.queryClient) {
      void options.queryClient.invalidateQueries({ queryKey: [resource] });
      void options.queryClient.invalidateQueries({ queryKey: ['svadmin', resource] });
    }
    return invalidated;
  }

  return {
    invalidateResource,
    formatRecordFollowUp: bridge.formatRecordFollowUp,
    async execute(
      operation: GenerativeAdminOperation,
      origin: GenerativeActionOrigin = {},
    ): Promise<GenerativeActionOutcome> {
      const outcome = await bridge.execute(operation, origin);
      if (
        outcome.ok &&
        (operation.kind === 'create' || operation.kind === 'update' || operation.kind === 'delete')
      ) {
        const invalidatedCacheKeys = invalidateResource(operation.resource);
        const recordId = 'id' in operation
          ? operation.id
          : (outcome.data && typeof outcome.data === 'object' && 'id' in (outcome.data as Record<string, unknown>))
            ? ((outcome.data as Record<string, unknown>)['id'] as string | number | undefined)
            : undefined;
        options.onResourceRefreshed?.({
          resource: operation.resource,
          kind: operation.kind,
          ...(recordId !== undefined ? { recordId } : {}),
          invalidatedCacheKeys,
          origin,
        });
      }
      return outcome;
    },
  };
}
