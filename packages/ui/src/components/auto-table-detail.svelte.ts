import { writeURLState, type AdminContextAccessor, type ResourceContract } from '@svadmin/core';
import { formatContractRouteId, parseContractRouteId } from '@svadmin/core/schema';

interface DetailControllerOptions {
  syncWithLocation: () => boolean;
  canRead: () => boolean;
  canShow: () => boolean;
  parsedParams: () => Record<string, string | undefined>;
  resource: () => ResourceContract;
  adminContext: AdminContextAccessor;
}

export function createAutoTableDetailController(options: DetailControllerOptions) {
  let detailOpenedInHistory = $state(false);
  let detailOpenedId = $state<string | number | undefined>();
  let detailRouteChangedInHistory = $state(false);
  let localDetailId = $state<string | number>();

  const detailState = $derived.by(() => {
    if (!options.syncWithLocation()) return { id: options.canRead() ? localDetailId : undefined, invalid: false };
    const route = options.parsedParams()['detail'];
    if (route === undefined || !options.canRead()) return { id: undefined, invalid: false };
    try { return { id: parseContractRouteId(options.resource(), route), invalid: false }; }
    catch { return { id: undefined, invalid: true }; }
  });
  const detailRecordId = $derived(detailState.id);
  const detailOpen = $derived(detailRecordId != null);

  $effect.pre(() => {
    if (!detailOpenedInHistory || detailOpenedId == null || detailRecordId == null) return;
    if (String(detailRecordId) !== String(detailOpenedId)) detailRouteChangedInHistory = true;
  });

  function open(id: string | number): void {
    if (!options.canRead() || !options.canShow()) return;
    if (!options.syncWithLocation()) { localDetailId = id; return; }
    detailOpenedInHistory = true;
    detailOpenedId = id;
    detailRouteChangedInHistory = false;
    writeURLState({ detailId: formatContractRouteId(options.resource(), id) }, options.adminContext, 'push');
  }

  function close(): void {
    if (!options.syncWithLocation()) { localDetailId = undefined; return; }
    if (detailOpenedInHistory && options.adminContext.routerProvider) {
      const routeChanged = detailRouteChangedInHistory;
      detailOpenedInHistory = false;
      detailOpenedId = undefined;
      detailRouteChangedInHistory = false;
      // 详情抽屉内切到上一条/下一条记录时不会卸载，history 栈顶仍是详情路由，
      // 此时单次 back() 会重新打开别的记录，需直接清除 URL 查询参数。
      if (routeChanged) {
        writeURLState({ detailId: undefined }, options.adminContext);
        return;
      }
      options.adminContext.routerProvider.back();
      return;
    }
    detailOpenedInHistory = false;
    detailOpenedId = undefined;
    detailRouteChangedInHistory = false;
    writeURLState({ detailId: undefined }, options.adminContext);
  }

  function reset(): void {
    detailOpenedInHistory = false;
    detailOpenedId = undefined;
    detailRouteChangedInHistory = false;
    localDetailId = undefined;
  }

  return {
    get state() { return detailState; },
    get recordId() { return detailRecordId; },
    get open() { return detailOpen; },
    openDetail: open,
    closeDetail: close,
    reset,
  };
}
