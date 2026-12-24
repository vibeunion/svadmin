<script lang="ts">
  import { ChevronLeft, ChevronRight, RefreshCw, Search } from '@lucide/svelte';
  import { onDestroy, untrack } from 'svelte';
  import { captureAdminContext, captureAuthSession, createEnterpriseRequestContext } from '@svadmin/core';
  import {
    ApprovalContractError, decodeApprovalList, decodeApprovalReceipt, decodeApprovalTransition,
  } from '@svadmin/core';
  import type {
    ApprovalProvider, ApprovalRecord, ApprovalTransition, EnterpriseProviderRequestContext,
  } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Badge } from '@svadmin/ui/components/ui/badge/index.js';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';
  import { Input } from '@svadmin/ui/components/ui/input/index.js';
  import * as Dialog from '@svadmin/ui/components/ui/dialog/index.js';
  import DataState from '@svadmin/ui/components/content/DataState.svelte';

  type ApprovalView = 'pending' | 'history';
  interface Props {
    provider: ApprovalProvider;
    requestContext?: EnterpriseProviderRequestContext;
    pageSize?: number;
    title?: string;
  }

  let { provider, requestContext, pageSize = 20, title }: Props = $props();
  const context = captureAdminContext();
  const i18n = useTranslation();
  let view = $state<ApprovalView>('pending');
  let search = $state('');
  let appliedSearch = $state('');
  let page = $state(1);
  let records = $state<ApprovalRecord[]>([]);
  let total = $state(0);
  let selectedId = $state<string>();
  let loading = $state(false);
  let error = $state<'load' | 'invalid' | 'conflict' | 'action'>();
  let actionPending = $state(false);
  let comment = $state('');
  let targetId = $state('');
  let actionDialog = $state<string>();
  let actionOpen = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let mounted = true;
  let epoch = 0;
  let requestScope: EnterpriseProviderRequestContext | undefined;
  let generatedRequestContext: EnterpriseProviderRequestContext | undefined;
  let lastTransition: ApprovalTransition | undefined;
  onDestroy(() => { mounted = false; clearTimeout(timer); });

  const activeRecord = $derived(records.find(record => record.id === selectedId));
  const activeAction = $derived(
    activeRecord?.allowedActions.find(action => action.id === actionDialog),
  );
  const centerState = $derived(
    loading
      ? 'loading'
      : error && records.length === 0
        ? 'error'
        : records.length === 0
          ? (appliedSearch ? 'filtered-empty' : 'empty')
          : 'ready',
  );
  const normalizedPageSize = $derived(Number.isSafeInteger(pageSize) && pageSize > 0 && pageSize <= 200 ? pageSize : 20);
  const totalPages = $derived(Math.max(1, Math.ceil(total / normalizedPageSize)));

  function resolveRequestContext(): EnterpriseProviderRequestContext {
    if (requestContext) return requestContext;
    const tenant = context.tenantCacheKey?.__svadminTenant;
    if (typeof tenant !== 'string' && typeof tenant !== 'number') throw new Error('Missing tenant context');
    if (generatedRequestContext?.tenantId === tenant) return generatedRequestContext;
    generatedRequestContext = createEnterpriseRequestContext({ tenantId: tenant });
    return generatedRequestContext;
  }

  async function load(): Promise<void> {
    if (actionPending) return;
    const currentEpoch = ++epoch;
    lastTransition = undefined;
    loading = true;
    error = undefined;
    records = [];
    actionDialog = undefined;
    actionOpen = false;
    try {
      const scope = resolveRequestContext();
      requestScope = scope;
      const result = decodeApprovalList(await provider.list(scope, {
        view, page, pageSize: normalizedPageSize, search: appliedSearch,
      }));
      if (!mounted || currentEpoch !== epoch || requestScope !== scope) return;
      records = result.data;
      total = result.total;
      selectedId = result.data.some(record => record.id === selectedId) ? selectedId : result.data[0]?.id;
      actionDialog = undefined;
      actionOpen = false;
    } catch (cause) {
      if (!mounted || currentEpoch !== epoch) return;
      error = cause instanceof ApprovalContractError ? 'invalid' : 'load';
      records = [];
      total = 0;
      selectedId = undefined;
    } finally {
      if (mounted && currentEpoch === epoch) loading = false;
    }
  }

  function scheduleSearch(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) return;
    search = event.currentTarget.value;
    clearTimeout(timer);
    timer = setTimeout(() => {
      appliedSearch = search.trim().slice(0, 200);
      page = 1;
    }, 250);
  }

  function clearSearch(): void {
    clearTimeout(timer);
    search = '';
    appliedSearch = '';
    page = 1;
  }

  function switchView(next: ApprovalView): void {
    if (view === next) return;
    view = next;
    page = 1;
    selectedId = undefined;
  }

  function openAction(action: string): void {
    if (loading || actionPending) return;
    if (!activeRecord?.allowedActions.some(candidate => candidate.id === action)) return;
    actionDialog = action;
    actionOpen = true;
    error = undefined;
    comment = '';
    targetId = '';
  }

  async function submitAction(): Promise<void> {
    const record = activeRecord;
    const action = activeAction;
    const scope = requestScope;
    if (!record || !action || !scope || !provider.transition || actionPending || loading) return;
    let input: ApprovalTransition;
    try {
      const target = targetId.trim() || undefined;
      // 原样重试复用标识；不同载荷不能共用幂等键。
      const previous = lastTransition;
      const retry = previous?.id === record.id
        && previous.expectedVersion === record.version
        && previous.action === action.id
        && previous.comment === comment
        && previous.targetId === target;
      input = decodeApprovalTransition({
        id: record.id,
        expectedVersion: record.version,
        action: action.id,
        comment,
        ...(target ? { targetId: target } : {}),
        idempotencyKey: retry ? previous.idempotencyKey : `${record.id}:${record.version}:${action.id}:${crypto.randomUUID()}`,
      }, record);
    } catch {
      error = 'action';
      return;
    }
    lastTransition = { ...input };
    actionPending = true;
    const actionEpoch = epoch;
    error = undefined;
    try {
      const receipt = decodeApprovalReceipt(await provider.transition(scope, input), input);
      if (!mounted || actionEpoch !== epoch) return;
      if (!receipt.ok) {
        error = 'conflict';
        return;
      }
      lastTransition = undefined;
      actionDialog = undefined;
      actionOpen = false;
      records = records.map(candidate => candidate.id === receipt.record.id ? receipt.record : candidate);
      selectedId = receipt.record.id;
    } catch (cause) {
      if (!mounted || actionEpoch !== epoch) return;
      error = cause instanceof ApprovalContractError ? 'invalid' : 'action';
    } finally {
      if (mounted && actionEpoch === epoch) actionPending = false;
    }
  }

  function canSubmit(action: ApprovalRecord['allowedActions'][number]): boolean {
    return (!action.commentRequired || !!comment.trim()) && (!action.targetRequired || !!targetId.trim());
  }

  $effect(() => {
    void provider;
    void view;
    void page;
    void appliedSearch;
    void requestContext;
    void normalizedPageSize;
    void context.tenantCacheKey?.__svadminTenant;
    void captureAuthSession(context.authProvider).cacheKey;
    untrack(() => {
      records = [];
      selectedId = undefined;
      actionDialog = undefined;
      actionOpen = false;
      actionPending = false;
      void load();
    });
  });
</script>

<section class="svadmin-approval-center grid min-w-0 gap-4" aria-label={title ?? i18n.t('approval.title')} data-svadmin-approval-center data-svadmin-approval-view={view} data-svadmin-approval-state={centerState}>
  <header class="svadmin-approval-center__header flex items-center justify-between gap-2" data-svadmin-approval-header>
    <div>
      <h2>{title ?? i18n.t('approval.title')}</h2>
    </div>
    <Button type="button" variant="outline" size="sm" aria-label={i18n.t('common.refresh')} disabled={loading || actionPending} onclick={() => void load()}>
      <RefreshCw class={loading ? 'svadmin-approval-center__spin animate-spin' : ''} />
    </Button>
  </header>
  <div class="svadmin-approval-center__toolbar flex flex-wrap items-center gap-2" data-svadmin-approval-toolbar>
    <Button type="button" aria-pressed={view === 'pending'} variant={view === 'pending' ? 'default' : 'outline'} onclick={() => switchView('pending')}>{i18n.t('approval.pending')}</Button>
    <Button type="button" aria-pressed={view === 'history'} variant={view === 'history' ? 'default' : 'outline'} onclick={() => switchView('history')}>{i18n.t('approval.history')}</Button>
    <label class="svadmin-approval-center__search flex min-w-[min(100%,20rem)] items-center gap-2">
      <Search aria-hidden="true" />
      <Input value={search} oninput={scheduleSearch} placeholder={i18n.t('approval.search')} aria-label={i18n.t('approval.search')} />
    </label>
  </div>
  {#if error && records.length > 0 && !actionOpen}
    <div role="alert">{i18n.t(`approval.${error}`)}</div>
  {/if}
  <div class="svadmin-approval-center__body grid grid-cols-1 overflow-hidden rounded-[var(--radius)] border border-border bg-card sm:grid-cols-[minmax(12rem,0.8fr)_minmax(0,1.6fr)]" data-svadmin-approval-body>
    <div class="svadmin-approval-center__list max-h-60 overflow-auto border-b border-border sm:max-h-none sm:border-e sm:border-b-0" data-svadmin-approval-list>
      {#if loading}
        <DataState state="loading" />
      {:else if records.length === 0 && error}
        <DataState
          state="error"
          title={error === 'invalid' ? i18n.t('approval.invalid') : i18n.t('approval.load')}
          description={i18n.locale === 'zh-CN' ? '请刷新后重试。' : 'Refresh and retry.'}
          retry={() => void load()}
        />
      {:else if records.length === 0}
        <DataState
          state={appliedSearch ? 'filtered-empty' : 'empty'}
          {...(appliedSearch ? {} : { title: i18n.t('approval.empty') })}
        />
        {#if appliedSearch}
          <Button type="button" variant="outline" size="sm" onclick={clearSearch}>{i18n.t('common.clear')}</Button>
        {/if}
      {:else}
        {#each records as record (record.id)}
          <button
            type="button"
            aria-pressed={record.id === selectedId}
            class="grid min-h-[var(--svadmin-table-head-h,2.5rem)] w-full gap-1 border-0 border-b border-border p-3 text-start transition-colors {record.id === selectedId ? 'selected bg-primary/8 text-primary' : 'bg-transparent text-foreground hover:bg-[var(--svadmin-fill-1,var(--muted))]'}"
            onclick={() => selectedId = record.id}
          >
            <strong>{record.title}</strong>
            <span class="text-sm text-muted-foreground">{record.applicant} · {record.status}</span>
          </button>
        {/each}
      {/if}
    </div>
    <div class="svadmin-approval-center__detail grid min-w-0 gap-3 p-4" data-svadmin-approval-detail>
      {#if activeRecord}
        <h3>{activeRecord.title}</h3>
        <Badge variant="outline">{activeRecord.status}</Badge>
        <p>{i18n.t('approval.applicant', { name: activeRecord.applicant })}</p>
        {#if activeRecord.attachments.length}
          <h4>{i18n.t('approval.attachments')}</h4>
          <ul class="m-0 ps-5">{#each activeRecord.attachments as attachment (attachment.id)}<li>{attachment.name}</li>{/each}</ul>
        {/if}
        <h4>{i18n.t('approval.history')}</h4>
        <ol class="m-0 ps-5">{#each activeRecord.history as event (event.id)}<li>{event.actor} · {event.action} · {event.comment || '—'}</li>{/each}</ol>
        {#if provider.transition && activeRecord.allowedActions.length}
          <div class="svadmin-approval-center__actions flex items-center gap-2">
            {#each activeRecord.allowedActions as action (action.id)}
              <Button type="button" disabled={actionPending} onclick={() => openAction(action.id)}>{action.label}</Button>
            {/each}
          </div>
        {/if}
      {:else}
        <p>{i18n.t('approval.select')}</p>
      {/if}
    </div>
  </div>
  <footer class="svadmin-approval-center__footer flex items-center justify-between gap-2" data-svadmin-approval-pagination>
    <Button type="button" aria-label={i18n.t('common.prev')} title={i18n.t('common.prev')} variant="outline" disabled={page <= 1 || loading} onclick={() => { page -= 1; }}>
      <ChevronLeft />
    </Button>
    <span>{page} / {totalPages}</span>
    <Button type="button" aria-label={i18n.t('common.next')} title={i18n.t('common.next')} variant="outline" disabled={page >= totalPages || loading} onclick={() => { page += 1; }}>
      <ChevronRight />
    </Button>
  </footer>
</section>

<Dialog.Root bind:open={actionOpen}>
  {#if actionDialog && activeRecord}
    <Dialog.Content class="svadmin-approval-center__dialog grid w-[min(28rem,calc(100vw-2rem))] gap-4" aria-label={activeAction?.label ?? i18n.t('common.confirmAction')}>
      <Dialog.Header>
        <Dialog.Title>{activeAction?.label}</Dialog.Title>
        <Dialog.Description>{i18n.t('approval.comment')}</Dialog.Description>
      </Dialog.Header>
      <label class="grid gap-1.5 text-sm">{i18n.t('approval.comment')}
        <textarea class="min-h-24 w-full rounded-[2px] border border-[var(--fill-2,var(--border))] bg-[var(--fill-2,var(--muted))] p-2 text-sm text-foreground outline-none focus:border-primary focus:bg-card" bind:value={comment} required={activeAction?.commentRequired} maxlength={10000}></textarea>
      </label>
      {#if activeAction?.targetRequired}
        <label class="grid gap-1.5 text-sm">{i18n.t('approval.target')}
          <Input bind:value={targetId} required maxlength={200} />
        </label>
      {/if}
      {#if error}<div role="alert">{i18n.t(`approval.${error}`)}</div>{/if}
      <Dialog.Footer>
        <Button type="button" variant="outline" onclick={() => { actionOpen = false; actionDialog = undefined; }}>{i18n.t('common.cancel')}</Button>
        <Button type="button" disabled={actionPending || !activeAction || !canSubmit(activeAction)} onclick={() => void submitAction()}>
          {actionPending ? i18n.t('common.processing') : i18n.t('common.confirm')}
        </Button>
      </Dialog.Footer>
    </Dialog.Content>
  {/if}
</Dialog.Root>
