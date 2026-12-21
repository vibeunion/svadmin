import type { WorkspaceTab } from '@svadmin/ui/components/MultiTabKeepAlive.svelte';
import type { WorkspaceDraftJsonObject, WorkspaceTabStateAdapter } from '@svadmin/ui';
import {
  businessDraftValues,
  DEFAULT_RESOURCE,
  DEFAULT_RESOURCES,
  DRAFT_BASELINE_KEY,
  draftFieldKeys,
  isRecord,
  MAX_TABS,
  parseRequestedWorkspaceTab,
  parseSyncTabIds,
  parseWorkspaceTabId,
  stableDraftJson,
  TAB_SYNC_VERSION,
  workspaceSyncChannelName,
  type WorkspaceTabsSyncMessage,
} from './workspace-tabs-model';

export interface WorkspaceDraftEditorHandle {
  restoreDraft(candidate: Record<string, unknown>): boolean;
  cancelDraftRestore(): void;
  getDraftToken(): symbol;
}

export interface PendingWorkspaceDraft {
  data: Record<string, unknown>;
}

export function requestedWorkspaceTabIdFromLocation(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return parseRequestedWorkspaceTab(window.location.hash);
}

export function attachWorkspaceExitCaptureListeners(options: {
  getRoot: () => HTMLDivElement | undefined;
  getTabs: () => WorkspaceTab[];
  captureAllTabs: (tabs: WorkspaceTab[]) => void;
}): () => void {
  const { getRoot, getTabs, captureAllTabs } = options;
  const handlePageHide = () => captureAllTabs(getTabs());
  const handleLocationChange = () => {
    const path = (window.location.hash.replace(/^#/, '') || '/').split('?')[0] ?? '/';
    if (path === '/workspace') return;
    if (getRoot()?.isConnected) captureAllTabs(getTabs());
  };
  const handleDocumentClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : undefined;
    const anchor = target?.closest<HTMLAnchorElement>('a[href]');
    if (!anchor) return;
    const next = new URL(anchor.href, window.location.href);
    const path = (next.hash.replace(/^#/, '') || next.pathname).split('?')[0] ?? '/';
    if (path === '/workspace') return;
    if (getRoot()?.isConnected) captureAllTabs(getTabs());
  };
  window.addEventListener('pagehide', handlePageHide);
  window.addEventListener('hashchange', handleLocationChange);
  window.addEventListener('popstate', handleLocationChange);
  document.addEventListener('click', handleDocumentClick, true);
  return () => {
    window.removeEventListener('pagehide', handlePageHide);
    window.removeEventListener('hashchange', handleLocationChange);
    window.removeEventListener('popstate', handleLocationChange);
    document.removeEventListener('click', handleDocumentClick, true);
  };
}

export function collectPendingWorkspaceDrafts(
  tabs: readonly WorkspaceTab[],
  suppressedDraftTabs: ReadonlySet<string>,
  tabAdapter: WorkspaceTabStateAdapter,
): Record<string, PendingWorkspaceDraft> {
  const next: Record<string, PendingWorkspaceDraft> = {};
  for (const tab of tabs) {
    const descriptor = parseWorkspaceTabId(tab.id);
    if (descriptor?.kind !== 'editor') continue;
    if (suppressedDraftTabs.has(tab.id)) continue;
    const data = tabAdapter.restore({ id: tab.id, path: tab.path })?.draftData;
    if (!data) continue;
    const values = businessDraftValues(data, draftFieldKeys(descriptor.resource));
    if (Object.keys(values).length === 0) continue;
    next[tab.id] = { data };
  }
  return next;
}

export function persistWorkspaceEditorDraft(options: {
  tab: WorkspaceTab;
  draft: Record<string, unknown> | undefined;
  token: symbol;
  editor: WorkspaceDraftEditorHandle | null | undefined;
  tabs: readonly WorkspaceTab[];
  tabAdapter: WorkspaceTabStateAdapter | undefined;
  draftDirtyTabs: Set<string>;
  isZh: boolean;
}): string | null {
  const { tab, draft, token, editor, tabs, tabAdapter, draftDirtyTabs, isZh } = options;
  if (!editor || editor.getDraftToken() !== token) return null;
  if (!tabs.some((candidate) => candidate.id === tab.id)) return null;
  if (!draft) return null;
  const descriptor = parseWorkspaceTabId(tab.id);
  if (descriptor?.kind !== 'editor' || !tabAdapter) return null;

  const fields = draftFieldKeys(descriptor.resource);
  const values = businessDraftValues(draft, fields);
  if (Object.keys(values).length === 0) return null;
  const baseline = draft[DRAFT_BASELINE_KEY];
  const clean =
    isRecord(baseline) && stableDraftJson(values) === stableDraftJson(businessDraftValues(baseline, fields));
  if (clean) {
    if (!draftDirtyTabs.has(tab.id)) return null;
    draftDirtyTabs.delete(tab.id);
    const result = tabAdapter.clear({ id: tab.id });
    if (result?.storage === 'failed') {
      return isZh
        ? '草稿删除失败，刷新后仍可能出现旧草稿。'
        : 'The draft could not be deleted; it may reappear after refresh.';
    }
    return null;
  }
  draftDirtyTabs.add(tab.id);
  tabAdapter.capture({ id: tab.id, path: tab.path }, { draft: true, draftData: draft as WorkspaceDraftJsonObject });
  const issue = tabAdapter.getLastDraftDataIssue();
  if (issue) {
    return isZh
      ? `草稿保存失败（${issue}），刷新后可能无法恢复。`
      : `Draft could not be saved (${issue}); it may not be recoverable after refresh.`;
  }
  return null;
}

export function replaceLocationWithEmptyWorkspace(): void {
  if (typeof window === 'undefined') return;
  const nextHash = '#/workspace';
  if (window.location.hash === nextHash) return;
  window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function navigateLocationToWorkspaceTab(
  tab: WorkspaceTab | undefined,
  currentParamTab: string,
  type: 'push' | 'replace',
): string | undefined {
  if (!tab || currentParamTab === tab.id) return undefined;
  const nextHash = `/workspace?tab=${encodeURIComponent(tab.id)}`;
  if (window.location.hash.replace(/^#/, '') === nextHash) return undefined;
  const url = new URL(window.location.href);
  url.hash = nextHash;
  if (type === 'push') window.history.pushState(null, '', url.href);
  else window.history.replaceState(null, '', url.href);
  window.dispatchEvent(new PopStateEvent('popstate'));
  return tab.id;
}

export function evaluateWorkspaceTabBeforeClose(options: {
  tab: WorkspaceTab;
  editorGuards: ReadonlyMap<string, (fn: () => void) => void>;
  editorGuardTokens: ReadonlyMap<string, symbol>;
  isDisposed: () => boolean;
  hasTab: (tabId: string) => boolean;
  onDeferredClose: (tabId: string) => void;
}): boolean {
  const { tab, editorGuards, editorGuardTokens, isDisposed, hasTab, onDeferredClose } = options;
  const descriptor = parseWorkspaceTabId(tab.id);
  if (descriptor?.kind !== 'editor') return true;
  const guard = editorGuards.get(tab.id);
  if (!guard) return tab.dirty !== true;
  const token = editorGuardTokens.get(tab.id);

  let proceeded = false;
  let guardReturned = false;
  guard(() => {
    proceeded = true;
    if (!guardReturned) return;
    if (isDisposed() || editorGuardTokens.get(tab.id) !== token) return;
    if (!hasTab(tab.id)) return;
    onDeferredClose(tab.id);
  });
  guardReturned = true;
  return proceeded;
}

export function openWorkspaceSyncBroadcastChannel(options: {
  scope: string;
  senderId: string;
  onRequestState: () => void;
  onReceiveState: (revision: number, senderId: string, tabIds: string[]) => void;
}): { channel: BroadcastChannel; dispose: () => void } | null {
  if (typeof BroadcastChannel !== 'function') return null;
  const { scope, senderId, onRequestState, onReceiveState } = options;
  const channel = new BroadcastChannel(workspaceSyncChannelName(scope));
  const handleMessage = (event: MessageEvent<unknown>) => {
    if (!isRecord(event.data)) return;
    const message = event.data as Record<string, unknown>;
    if (message['version'] !== TAB_SYNC_VERSION || message['scope'] !== scope || message['senderId'] === senderId)
      return;
    if (message['type'] === 'request') {
      onRequestState();
      return;
    }
    if (message['type'] !== 'state') return;
    const revision = message['revision'];
    const remoteSender = message['senderId'];
    if (
      typeof revision !== 'number' ||
      !Number.isInteger(revision) ||
      revision < 0 ||
      typeof remoteSender !== 'string' ||
      !remoteSender
    )
      return;
    const tabIds = parseSyncTabIds(message['tabIds']);
    if (tabIds) onReceiveState(revision, remoteSender, tabIds);
  };
  channel.addEventListener('message', handleMessage);
  channel.postMessage({
    version: TAB_SYNC_VERSION,
    type: 'request',
    scope,
    senderId,
  } satisfies WorkspaceTabsSyncMessage);
  return {
    channel,
    dispose: () => {
      channel.removeEventListener('message', handleMessage);
      channel.close();
    },
  };
}

export function resolveHydratedWorkspaceTabSelection(options: {
  stored: { tabIds: string[]; activeTabId?: string | undefined } | undefined;
  localTabsChanged: boolean;
  scopeChanged: boolean;
  createTabFromId: (id: string) => WorkspaceTab | undefined;
}): { tabs: WorkspaceTab[]; activeTabId: string } | null {
  const { stored, localTabsChanged, scopeChanged, createTabFromId } = options;
  if (stored && (!localTabsChanged || scopeChanged)) {
    const requested = requestedWorkspaceTabIdFromLocation();
    const requestedActive = requested && stored.tabIds.includes(requested) ? requested : undefined;
    const tabs = stored.tabIds.flatMap((id) => {
      const tab = createTabFromId(id);
      return tab ? [tab] : [];
    });
    return {
      tabs,
      activeTabId: requestedActive ?? stored.activeTabId ?? stored.tabIds[0] ?? '',
    };
  }
  if (!stored && scopeChanged) {
    const requested = requestedWorkspaceTabIdFromLocation();
    const tabIds: string[] = [...DEFAULT_RESOURCES];
    if (requested && !tabIds.includes(requested)) tabIds.push(requested);
    const tabs = tabIds.flatMap((id) => {
      const tab = createTabFromId(id);
      return tab ? [tab] : [];
    });
    return {
      tabs,
      activeTabId: requested ?? DEFAULT_RESOURCE,
    };
  }
  return null;
}

export function buildPersistableWorkspaceTabPayload(
  observedTabs: readonly WorkspaceTab[],
  observedActive: string,
): { tabIds: string[]; activeTabId: string | undefined } | null {
  const tabIds: string[] = [];
  for (const tab of observedTabs) {
    if (parseWorkspaceTabId(tab.id) && !tabIds.includes(tab.id)) tabIds.push(tab.id);
  }
  if (tabIds.length > MAX_TABS) return null;
  const activeTabId =
    parseWorkspaceTabId(observedActive) && tabIds.includes(observedActive) ? observedActive : undefined;
  return { tabIds, activeTabId };
}
