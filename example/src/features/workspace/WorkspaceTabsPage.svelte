<!-- // @vibe-escape: Level 3 Headless / multi-tab keepalive and dynamic layout orchestrator -->
<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from 'svelte';
  import { captureAdminContext, useGetIdentity, useParsed } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import type {
    WorkspaceTab,
    WorkspaceTabLimitReachedDetail,
    WorkspaceTabOpenResult,
  } from '@svadmin/ui/components/MultiTabKeepAlive.svelte';
  import { createWorkspaceTabStateAdapter, type ListStateSnapshot, type WorkspaceTabStateAdapter } from '@svadmin/ui';
  import WorkspaceTabsView from './WorkspaceTabsView.svelte';
  import {
    adapterDraftFields,
    createSessionTabStateStorage,
    createSyncSenderId,
    createWorkspaceEditorTab,
    createWorkspaceTab,
    createWorkspaceTabFromId,
    decodePersistedListState,
    DEFAULT_EDITOR_RECORD_ID,
    DEFAULT_RESOURCE,
    DEFAULT_RESOURCES,
    encodePersistedListState,
    type PendingRemoteTabState,
    readStoredWorkspaceTabs,
    TAB_STATE_KEY_PREFIX,
    TAB_SYNC_VERSION,
    validWorkspaceTabIds,
    withoutTab,
    workspaceSessionScope,
    workspaceTenantScope,
    workspaceUserScope,
    writeStoredWorkspaceTabs,
    type EditableResource,
    type WorkspaceResource,
    type WorkspaceTabsSyncMessage,
  } from './workspace-tabs-model';
  import {
    attachWorkspaceExitCaptureListeners,
    buildPersistableWorkspaceTabPayload,
    collectPendingWorkspaceDrafts,
    evaluateWorkspaceTabBeforeClose,
    navigateLocationToWorkspaceTab,
    openWorkspaceSyncBroadcastChannel,
    persistWorkspaceEditorDraft,
    replaceLocationWithEmptyWorkspace,
    requestedWorkspaceTabIdFromLocation,
    resolveHydratedWorkspaceTabSelection,
    type PendingWorkspaceDraft,
    type WorkspaceDraftEditorHandle,
  } from './workspace-tabs-runtime';
  import { createWorkspaceScrollController } from './workspace-tabs-scroll';
  import './workspace-tabs.css';

  const adminContext = captureAdminContext();
  const i18n = useTranslation();
  const parsed = useParsed();
  const isZh = $derived(i18n.locale === 'zh-CN');

  function resourceLabel(resource: WorkspaceResource | EditableResource): string {
    return adminContext.getResource(resource).label || resource;
  }

  const createTab = (resource: WorkspaceResource): WorkspaceTab =>
    createWorkspaceTab(resource, resourceLabel(resource));
  const createEditorTab = (resource: EditableResource, recordId: string): WorkspaceTab =>
    createWorkspaceEditorTab(resource, recordId, resourceLabel(resource), isZh);
  const createTabFromId = (id: string): WorkspaceTab | undefined => createWorkspaceTabFromId(id, resourceLabel, isZh);

  const initialRequestedTabId = untrack(requestedWorkspaceTabIdFromLocation);
  const initialTabIds: string[] = [...DEFAULT_RESOURCES];
  if (initialRequestedTabId && !initialTabIds.includes(initialRequestedTabId as WorkspaceResource)) {
    initialTabIds.push(initialRequestedTabId);
  }
  const identity = useGetIdentity();
  const tenantIdentity = $derived(adminContext.tenantCacheKey?.__svadminTenant);
  const userScope = $derived.by(() => workspaceUserScope(identity.data));
  const tenantScope = $derived(workspaceTenantScope(tenantIdentity));
  const sessionScope = $derived.by(() => workspaceSessionScope(identity.data, tenantIdentity));

  let tabs = $state<WorkspaceTab[]>(
    initialTabIds.flatMap((id) => {
      const tab = createTabFromId(id);
      return tab ? [tab] : [];
    }),
  );
  let activeTabId = $state<string>(initialRequestedTabId ?? DEFAULT_RESOURCE);
  let notice = $state('');
  let pendingDrafts = $state<Record<string, PendingWorkspaceDraft>>({});
  const suppressedDraftTabs = new Set<string>();
  const draftDirtyTabs = new Set<string>();
  let editorInstances = $state<Record<string, WorkspaceDraftEditorHandle | null | undefined>>({});
  function forgetEditorInstance(tabId: string): void {
    if (Object.prototype.hasOwnProperty.call(editorInstances, tabId)) {
      editorInstances[tabId] = undefined;
    }
  }
  let root: HTMLDivElement | undefined = $state();
  let tabsRef: { openTab: (tab: WorkspaceTab) => Promise<WorkspaceTabOpenResult> } | undefined = $state();
  let tabSyncChannel: BroadcastChannel | undefined;
  let tabSyncReady = $state(0);
  const tabSyncSenderId = createSyncSenderId();
  let tabSyncScope: string | undefined;
  let pendingRemoteTabState: PendingRemoteTabState | undefined;
  let lastPublishedTabIds: string | undefined;
  let tabSyncRevision = 0;
  let lastAcceptedStateRevision = 0;
  let lastAcceptedStateSenderId = tabSyncSenderId;
  let tabSyncLocalMutation = $state(0);

  let adapter: WorkspaceTabStateAdapter | undefined;
  let adapterScope: string | undefined;
  let hydratedScope = $state<string | undefined>(undefined);
  let localTabsChanged = false;
  const opening = new Set<string>();
  const editorGuards = new Map<string, (fn: () => void) => void>();
  const editorGuardTokens = new Map<string, symbol>();
  let pendingTabId: string | undefined;
  let previousActiveId = untrack(() => activeTabId);
  let disposed = false;
  let guardScope = untrack(() => sessionScope);

  $effect.pre(() => {
    const scope = sessionScope;
    if (scope === guardScope) return;
    guardScope = scope;
    editorGuards.clear();
    editorGuardTokens.clear();
    pendingDrafts = {};
    suppressedDraftTabs.clear();
    draftDirtyTabs.clear();
    for (const tabId of Object.keys(editorInstances)) forgetEditorInstance(tabId);
  });

  onDestroy(() => {
    if (root?.isConnected) scrollController.captureAllTabs(tabs);
    disposed = true;
    scrollController.cancelRestore();
    scrollController.dispose();
    adapter?.dispose();
  });

  onMount(() =>
    attachWorkspaceExitCaptureListeners({
      getRoot: () => root,
      getTabs: () => tabs,
      captureAllTabs: (currentTabs) => scrollController.captureAllTabs(currentTabs),
    }),
  );

  function currentAdapter(): WorkspaceTabStateAdapter | undefined {
    const scope = sessionScope;
    const user = userScope;
    if (!scope || !user) return undefined;
    if (!adapter || adapterScope !== scope) {
      adapter?.dispose();
      adapter = createWorkspaceTabStateAdapter({
        tenantId: tenantScope ?? scope,
        storage: createSessionTabStateStorage() ?? null,
        keyPrefix: TAB_STATE_KEY_PREFIX,
        userId: user,
        draftFields: adapterDraftFields(),
      });
      adapterScope = scope;
    }
    return adapter;
  }

  function clearDraftUiState(tabId: string): void {
    pendingDrafts = withoutTab(pendingDrafts, tabId);
    suppressedDraftTabs.delete(tabId);
    draftDirtyTabs.delete(tabId);
  }

  const workspaceTabIds = (): string[] => validWorkspaceTabIds(tabs);

  function postWorkspaceTabState(force = false): void {
    const scope = sessionScope;
    const channel = tabSyncChannel;
    if (!scope || hydratedScope !== scope || !channel) return;
    const tabIds = workspaceTabIds();
    const serialized = JSON.stringify(tabIds);
    if (!force && serialized === lastPublishedTabIds) return;
    if (serialized !== lastPublishedTabIds) {
      tabSyncRevision += 1;
      lastAcceptedStateRevision = tabSyncRevision;
      lastAcceptedStateSenderId = tabSyncSenderId;
    }
    lastPublishedTabIds = serialized;
    const message: WorkspaceTabsSyncMessage = {
      version: TAB_SYNC_VERSION,
      type: 'state',
      scope,
      senderId: tabSyncSenderId,
      revision: tabSyncRevision,
      tabIds,
    };
    channel.postMessage(message);
  }

  function retireRemoteTab(tabId: string): void {
    scrollController.cancelRestore(tabId);
    editorGuards.delete(tabId);
    editorGuardTokens.delete(tabId);
    forgetEditorInstance(tabId);
    clearDraftUiState(tabId);
    currentAdapter()?.clear({ id: tabId });
  }

  function applyRemoteTabState(tabIds: string[]): void {
    const nextIds = new Set(tabIds);
    const removed = tabs.filter((tab) => !nextIds.has(tab.id));
    if (removed.some((tab) => tab.dirty === true)) {
      notice = isZh
        ? '其他窗口关闭了当前有未保存更改的标签，本窗口保留该标签。'
        : 'Another window closed a tab with unsaved changes; this window kept it open.';
      return;
    }

    const existing = new Map(tabs.map((tab) => [tab.id, tab]));
    for (const tab of removed) retireRemoteTab(tab.id);
    tabs = tabIds.flatMap((id) => {
      const current = existing.get(id);
      if (current) return [current];
      const tab = createTabFromId(id);
      return tab ? [tab] : [];
    });
    if (!tabs.some((tab) => tab.id === activeTabId)) {
      activeTabId = tabs[0]?.id ?? '';
    }
    refreshPendingDrafts();
    lastPublishedTabIds = JSON.stringify(workspaceTabIds());
  }

  const markLocalTabCollectionChanged = (): void => {
    tabSyncLocalMutation += 1;
  };

  function receiveRemoteTabState(scope: string, revision: number, senderId: string, tabIds: string[]): void {
    if (
      revision < lastAcceptedStateRevision ||
      (revision === lastAcceptedStateRevision && senderId <= lastAcceptedStateSenderId)
    )
      return;
    tabSyncRevision = revision;
    lastAcceptedStateRevision = revision;
    lastAcceptedStateSenderId = senderId;
    if (hydratedScope !== scope) {
      pendingRemoteTabState = { revision, senderId, tabIds };
      return;
    }
    applyRemoteTabState(tabIds);
  }

  function refreshPendingDrafts(): void {
    const tabAdapter = currentAdapter();
    if (!tabAdapter) return;
    pendingDrafts = collectPendingWorkspaceDrafts(tabs, suppressedDraftTabs, tabAdapter);
  }

  function persistEditorDraft(tab: WorkspaceTab, draft: Record<string, unknown> | undefined, token: symbol): void {
    const nextNotice = persistWorkspaceEditorDraft({
      tab,
      draft,
      token,
      editor: editorInstances[tab.id],
      tabs,
      tabAdapter: currentAdapter(),
      draftDirtyTabs,
      isZh,
    });
    if (nextNotice) notice = nextNotice;
  }

  function confirmDraft(tab: WorkspaceTab): void {
    const pending = pendingDrafts[tab.id];
    if (!pending) return;
    const editor = editorInstances[tab.id];
    if (!editor) {
      notice = isZh ? '草稿恢复失败：编辑器尚未就绪。' : 'Draft restore failed: the editor is not ready.';
      return;
    }
    if (!editor.restoreDraft(pending.data)) {
      notice = isZh
        ? '草稿恢复失败，当前表单未改变。请重试或丢弃草稿。'
        : 'Draft restore failed and the form was left unchanged. Retry or discard the draft.';
      return;
    }
    pendingDrafts = withoutTab(pendingDrafts, tab.id);
    suppressedDraftTabs.add(tab.id);
  }

  function discardDraft(tab: WorkspaceTab): void {
    clearDraftUiState(tab.id);
    editorInstances[tab.id]?.cancelDraftRestore();
    const result = currentAdapter()?.clear({ id: tab.id });
    if (result?.storage === 'failed') {
      notice = isZh
        ? '草稿删除失败，刷新后仍可能出现旧草稿。'
        : 'The draft could not be deleted; it may reappear after refresh.';
    }
  }

  function handleEditorSaved(tabId: string): void {
    clearDraftUiState(tabId);
    editorInstances[tabId]?.cancelDraftRestore();
    const result = currentAdapter()?.clear({ id: tabId });
    if (result?.storage === 'failed') {
      notice = isZh
        ? '草稿清理失败，旧草稿可能在刷新后出现。'
        : 'Draft cleanup failed; an old draft may reappear after refresh.';
    }
  }

  function readTabListState(tab: WorkspaceTab): ListStateSnapshot | undefined {
    const tabAdapter = currentAdapter();
    if (!tabAdapter) return undefined;
    const state = tabAdapter.restore({ id: tab.id, path: tab.path });
    return decodePersistedListState(state?.query, tab);
  }

  function persistTabListState(tab: WorkspaceTab, snapshot: ListStateSnapshot): void {
    const tabAdapter = currentAdapter();
    if (!tabAdapter) return;
    tabAdapter.capture({ id: tab.id, path: tab.path }, { query: encodePersistedListState(tab, snapshot) });
  }

  const scrollController = createWorkspaceScrollController({
    getRoot: () => root,
    getAdapter: () => currentAdapter(),
    isDisposed: () => disposed,
    afterRender: tick,
    requestAnimationFrame: (callback) => requestAnimationFrame(callback),
    cancelAnimationFrame: (handle) => cancelAnimationFrame(handle),
  });

  function replaceWithEmptyWorkspace(): void {
    pendingTabId = undefined;
    replaceLocationWithEmptyWorkspace();
  }

  function navigateToTab(tab: WorkspaceTab | undefined, type: 'push' | 'replace'): void {
    const nextPending = navigateLocationToWorkspaceTab(tab, parsed.params['tab'] ?? '', type);
    if (nextPending !== undefined) pendingTabId = nextPending;
  }

  function handleSelect(tab: WorkspaceTab): void {
    localTabsChanged = true;
    notice = '';
    navigateToTab(tab, 'push');
  }

  function handleClose(tabId: string): void {
    localTabsChanged = true;
    markLocalTabCollectionChanged();
    retireRemoteTab(tabId);
  }

  function registerEditorGuard(tabId: string, guard: (fn: () => void) => void): void {
    editorGuardTokens.set(tabId, Symbol(tabId));
    editorGuards.set(tabId, guard);
  }

  function setTabDirty(tabId: string, dirty: boolean): void {
    const current = tabs.find((tab) => tab.id === tabId);
    if (!current || current.dirty === dirty) return;
    tabs = tabs.map((tab) => (tab.id === tabId ? { ...tab, dirty } : tab));
  }

  function closeTabById(tabId: string): void {
    const index = tabs.findIndex((tab) => tab.id === tabId);
    if (index === -1) return;
    localTabsChanged = true;
    markLocalTabCollectionChanged();
    retireRemoteTab(tabId);
    const wasActive = activeTabId === tabId;
    tabs = tabs.filter((tab) => tab.id !== tabId);
    if (wasActive) {
      activeTabId = tabs[Math.min(index, tabs.length - 1)]?.id ?? '';
    }
  }

  const beforeClose = (tab: WorkspaceTab): boolean =>
    evaluateWorkspaceTabBeforeClose({
      tab,
      editorGuards,
      editorGuardTokens,
      isDisposed: () => disposed,
      hasTab: (tabId) => tabs.some((candidate) => candidate.id === tabId),
      onDeferredClose: closeTabById,
    });

  function handleCloseAll(): void {
    localTabsChanged = true;
    markLocalTabCollectionChanged();
    notice = '';
  }

  function handleLimitReached(detail: WorkspaceTabLimitReachedDetail): void {
    notice = isZh
      ? `无法打开 ${detail.tab.title}：标签上限为 ${detail.maxTabs}，且没有可安全淘汰的标签。`
      : `Unable to open ${detail.tab.title}: the tab limit is ${detail.maxTabs} and no safe tab can be evicted.`;
  }

  async function openEditor(resource: EditableResource): Promise<void> {
    const tab = createEditorTab(resource, DEFAULT_EDITOR_RECORD_ID);
    if (opening.has(tab.id) || disposed) return;
    localTabsChanged = true;
    opening.add(tab.id);
    notice = '';
    try {
      const result = await tabsRef?.openTab(tab);
      if (!result) return;
      if (result.status === 'rejected' && result.reason !== 'limit-reached') {
        notice = isZh
          ? `无法打开 ${tab.title}（${result.reason}）。`
          : `Unable to open ${tab.title} (${result.reason}).`;
      } else if (result.status === 'opened') {
        markLocalTabCollectionChanged();
        refreshPendingDrafts();
      }
    } finally {
      opening.delete(tab.id);
    }
  }

  async function openResource(resource: WorkspaceResource): Promise<void> {
    if (opening.has(resource) || disposed) return;
    localTabsChanged = true;
    opening.add(resource);
    notice = '';
    try {
      const result = await tabsRef?.openTab(createTab(resource));
      if (!result) return;
      if (result.status === 'rejected') {
        if (result.reason !== 'limit-reached') {
          notice = isZh
            ? `无法打开 ${resourceLabel(resource)}（${result.reason}）。`
            : `Unable to open ${resourceLabel(resource)} (${result.reason}).`;
        }
      } else if (result.status === 'opened') {
        markLocalTabCollectionChanged();
      }
    } finally {
      opening.delete(resource);
    }
  }

  $effect.pre(() => {
    const next = activeTabId;
    if (!next || next === previousActiveId) return;
    const previous = tabs.find((tab) => tab.id === previousActiveId);
    const current = tabs.find((tab) => tab.id === next);
    if (previous) scrollController.snapshotTab(previous);
    previousActiveId = next;
    if (current) scrollController.requestRestore(current);
  });

  $effect(() => {
    const scope = sessionScope;
    return untrack(() => {
      const resetSyncState = (nextScope: string | undefined) => {
        tabSyncChannel?.close();
        tabSyncChannel = undefined;
        tabSyncReady += 1;
        tabSyncScope = nextScope;
        pendingRemoteTabState = undefined;
        lastPublishedTabIds = undefined;
        tabSyncRevision = 0;
        lastAcceptedStateRevision = 0;
        lastAcceptedStateSenderId = tabSyncSenderId;
      };
      if (!scope) {
        resetSyncState(undefined);
        return;
      }
      if (tabSyncScope === scope && tabSyncChannel) return;
      resetSyncState(scope);

      const handle = openWorkspaceSyncBroadcastChannel({
        scope,
        senderId: tabSyncSenderId,
        onRequestState: () => postWorkspaceTabState(true),
        onReceiveState: (revision, senderId, tabIds) => receiveRemoteTabState(scope, revision, senderId, tabIds),
      });
      if (!handle) return;
      tabSyncChannel = handle.channel;
      tabSyncReady += 1;
      return () => {
        handle.dispose();
        if (tabSyncChannel === handle.channel) {
          tabSyncChannel = undefined;
          tabSyncReady += 1;
        }
      };
    });
  });

  $effect(() => {
    const scope = sessionScope;
    if (!scope || hydratedScope === scope) return;

    const scopeChanged = hydratedScope !== undefined;
    if (scopeChanged) localTabsChanged = false;
    const hydrated = resolveHydratedWorkspaceTabSelection({
      stored: readStoredWorkspaceTabs(scope),
      localTabsChanged,
      scopeChanged,
      createTabFromId,
    });
    if (hydrated) {
      tabs = hydrated.tabs;
      activeTabId = hydrated.activeTabId;
    }
    hydratedScope = scope;

    if (pendingRemoteTabState) {
      const remoteState = pendingRemoteTabState;
      pendingRemoteTabState = undefined;
      applyRemoteTabState(remoteState.tabIds);
    }

    const active = tabs.find((tab) => tab.id === activeTabId);
    if (active) scrollController.requestRestore(active);
    refreshPendingDrafts();
  });

  $effect(() => {
    const scope = sessionScope;
    const payload = buildPersistableWorkspaceTabPayload(tabs, activeTabId);
    if (!scope || hydratedScope !== scope || !payload) return;
    writeStoredWorkspaceTabs(scope, payload);
  });

  $effect(() => {
    void [sessionScope, hydratedScope, tabSyncReady, tabSyncLocalMutation];
    untrack(() => postWorkspaceTabState());
  });

  $effect(() => {
    if (parsed.resourcePath !== 'workspace') return;
    if (tabs.length !== 0 || activeTabId !== '') return;
    replaceWithEmptyWorkspace();
  });

  $effect(() => {
    if (parsed.resourcePath !== 'workspace') return;
    const requested = parsed.params['tab'];

    if (pendingTabId !== undefined) {
      if (requested === pendingTabId) pendingTabId = undefined;
      else return;
    }

    if (tabs.length === 0) {
      if (requested !== undefined) replaceWithEmptyWorkspace();
      return;
    }

    const fallback = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];
    if (!requested) {
      navigateToTab(fallback, 'replace');
      return;
    }

    const existing = tabs.find((tab) => tab.id === requested);
    if (existing) {
      if (activeTabId !== existing.id) activeTabId = existing.id;
      return;
    }

    if (fallback) navigateToTab(fallback, 'replace');
  });
</script>

<WorkspaceTabsView
  bind:root
  bind:tabs
  bind:activeTabId
  bind:tabsRef
  bind:editorInstances
  {notice}
  {isZh}
  {hydratedScope}
  {sessionScope}
  {pendingDrafts}
  {resourceLabel}
  onOpenResource={(resource) => void openResource(resource)}
  onOpenEditor={() => void openEditor('crm_accounts')}
  onSelect={handleSelect}
  onClose={handleClose}
  onBeforeClose={beforeClose}
  onCloseAll={handleCloseAll}
  onTabLimitReached={handleLimitReached}
  {readTabListState}
  {persistTabListState}
  {confirmDraft}
  {discardDraft}
  {persistEditorDraft}
  {handleEditorSaved}
  {setTabDirty}
  {registerEditorGuard}
  {closeTabById}
/>
