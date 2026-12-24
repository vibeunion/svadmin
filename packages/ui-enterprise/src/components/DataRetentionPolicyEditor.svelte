<script lang="ts">
  import { untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import type {
    RetentionAction,
    RetentionPolicy,
  } from './retention-utils.js';
  import {
    calculateRetentionMetrics,
    detectPolicyConflicts,
  } from './retention-utils.js';

  export interface DataRetentionPolicyEditorProps {
    policies?: RetentionPolicy[];
    class?: string;
    onSave?: (policies: RetentionPolicy[]) => void;
    onRunManualArchive?: (policy: RetentionPolicy) => void;
  }

  const {
    policies: initialPolicies = [],
    class: className = '',
    onSave,
    onRunManualArchive,
  }: DataRetentionPolicyEditorProps = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.startsWith('zh'));

  // Internal reactive policies with guarded prop sync
  let policyList = $state<RetentionPolicy[]>(untrack(() => initialPolicies.map(policy => ({ ...policy }))));
  let prevPoliciesProp = untrack(() => initialPolicies);
  let prevPoliciesSnap = untrack(() => JSON.stringify(initialPolicies));

  $effect.pre(() => {
    const snap = JSON.stringify(initialPolicies);
    if (initialPolicies === prevPoliciesProp && snap === prevPoliciesSnap) return;
    prevPoliciesProp = initialPolicies;
    prevPoliciesSnap = snap;
    policyList = initialPolicies.map(policy => ({ ...policy }));
    isEditing = false;
    validationError = '';
  });

  const metrics = $derived(calculateRetentionMetrics(policyList));
  const conflicts = $derived(detectPolicyConflicts(policyList, i18n.locale));

  // Edit / Add Modal state
  let isEditing = $state(false);
  let editId = $state('');
  let editName = $state('');
  let editResource = $state('audit_logs');
  let editDays = $state<number | undefined>(180);
  let editAction = $state<RetentionAction>('archive_cold_storage');
  let editTargetStorage = $state('');
  let editCondition = $state('');
  let validationError = $state('');

  // Search & Filter
  let searchQuery = $state('');
  let filterAction = $state<'ALL' | RetentionAction>('ALL');

  const filteredPolicies = $derived.by(() => {
    return policyList.filter((p) => {
      if (filterAction !== 'ALL' && p.action !== filterAction) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesResource = p.resource.toLowerCase().includes(q);
        if (!matchesName && !matchesResource) return false;
      }
      return true;
    });
  });

  function openCreateModal() {
    editId = `ret-${Date.now()}`;
    editName = '';
    editResource = '';
    editDays = 180;
    editAction = 'archive_cold_storage';
    editTargetStorage = '';
    editCondition = '';
    validationError = '';
    isEditing = true;
  }

  function openEditModal(p: RetentionPolicy) {
    editId = p.id;
    editName = p.name;
    editResource = p.resource;
    editDays = p.retentionDays;
    editAction = p.action;
    editTargetStorage = p.targetStorage || '';
    editCondition = p.filterCondition || '';
    validationError = '';
    isEditing = true;
  }

  function savePolicy() {
    validationError = '';
    if (!editName.trim() || !editResource.trim()) {
      validationError = isZh ? '规则名称和目标数据资源不能为空' : 'Policy name and target resource are required';
      return;
    }
    if (typeof editDays !== 'number' || !Number.isSafeInteger(editDays) || editDays < 1) {
      validationError = isZh ? '保留期限必须为正整数天数' : 'Retention days must be a positive integer';
      return;
    }
    const requiresStorage = editAction === 'archive_cold_storage' || editAction === 'mask_and_archive';
    if (requiresStorage && !editTargetStorage.trim()) {
      validationError = isZh ? '归档动作必须填写目标存储路径' : 'Target storage path is required for archival actions';
      return;
    }
    const existingIndex = policyList.findIndex(p => p.id === editId);
    const previous = policyList[existingIndex];
    const item: RetentionPolicy = {
      ...previous,
      id: editId,
      name: editName.trim(),
      resource: editResource.trim(),
      retentionDays: editDays,
      action: editAction,
      status: previous?.status ?? 'draft',
      estimatedRows: previous?.estimatedRows ?? 0,
      estimatedStorageMb: previous?.estimatedStorageMb ?? 0,
    };
    delete item.targetStorage;
    delete item.filterCondition;
    if (requiresStorage) item.targetStorage = editTargetStorage.trim();
    if (editCondition.trim()) item.filterCondition = editCondition.trim();

    if (existingIndex >= 0) {
      policyList[existingIndex] = item;
    } else {
      policyList = [...policyList, item];
    }

    onSave?.($state.snapshot(policyList));
    isEditing = false;
  }

  function toggleStatus(policy: RetentionPolicy) {
    policy.status = policy.status === 'active' ? 'paused' : 'active';
    onSave?.($state.snapshot(policyList));
  }

  function deletePolicy(id: string) {
    policyList = policyList.filter(p => p.id !== id);
    onSave?.($state.snapshot(policyList));
  }

  function handleTriggerManual(p: RetentionPolicy) {
    onRunManualArchive?.(p);
  }

  function getActionBadge(act: RetentionAction) {
    switch (act) {
      case 'hard_delete':
        return 'bg-destructive/15 text-destructive border-destructive/25';
      case 'archive_cold_storage':
        return 'bg-primary/15 text-primary border-primary/25';
      case 'mask_and_archive':
        return 'bg-warning/15 text-warning dark:text-warning border-warning/25';
      case 'soft_delete':
        return 'bg-muted text-muted-foreground border-border';
    }
  }

  function getActionLabel(act: RetentionAction) {
    switch (act) {
      case 'hard_delete':
        return isZh ? '物理销毁 (Hard Delete)' : 'Hard Delete';
      case 'archive_cold_storage':
        return isZh ? '冷存储归档 (Glacier/S3)' : 'Cold Storage (Glacier/S3)';
      case 'mask_and_archive':
        return isZh ? '脱敏后归档 (Mask & Archive)' : 'Mask & Archive';
      case 'soft_delete':
        return isZh ? '软删除标记 (Soft Delete)' : 'Soft Delete';
    }
  }
</script>

<div
  class="w-full flex flex-col gap-6 p-6 bg-background text-foreground rounded-md border border-border shadow-sm {className}"
  data-svadmin-component="DataRetentionPolicyEditor"
  data-svadmin-resource="data_retention_policies"
>
  <!-- Header -->
  <div class="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
    <div class="flex flex-col gap-1">
      <div class="flex items-center gap-2">
        <h2 class="text-xl font-bold tracking-tight text-foreground">{isZh ? '数据生命周期与合规归档中心 (Retention Studio)' : 'Data Lifecycle & Retention Studio'}</h2>
        <span class="text-xs px-2 py-0.5 rounded-full font-medium bg-primary/10 text-primary border border-primary/20">
          {isZh ? 'GDPR & 等保 2.0 合规' : 'GDPR & Compliance'}
        </span>
      </div>
      <p class="text-sm text-muted-foreground">
        {isZh ? '配置资源数据留存期限（Retention Policy），支持自动下沉至冷存储、定期物理安全擦除与合规审计报表生成。' : 'Configure resource retention policies with automated cold-storage tiering, secure deletion, and compliance audit reporting.'}
      </p>
    </div>

    <div class="flex items-center gap-2">
      <button
        type="button"
        onclick={openCreateModal}
        class="inline-flex items-center justify-center text-xs font-semibold px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
      >
        <svg class="w-3.5 h-3.5 me-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        {isZh ? '新建留存规则' : 'New Policy'}
      </button>
    </div>
  </div>

  <!-- Conflict Warnings Banner -->
  {#if conflicts.length > 0}
    <div class="p-3.5 rounded-lg bg-warning/10 border border-warning/30 flex flex-col gap-1 text-xs text-warning dark:text-warning">
      <span class="font-bold flex items-center gap-1.5">
        {isZh ? '⚠️ 检测到规则重叠与潜在冲突提示:' : '⚠️ Overlapping or Conflicting Policies Detected:'}
      </span>
      {#each conflicts as warn, i (i)}
        <p class="text-[11px] leading-relaxed ps-4">• {warn}</p>
      {/each}
    </div>
  {/if}

  <!-- Metrics Strip -->
  <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
    <div class="p-3 rounded-lg bg-card border border-border flex flex-col gap-1">
      <span class="text-xs text-muted-foreground">{isZh ? '活跃生命周期策略' : 'Active Policies'}</span>
      <span class="text-xl font-bold text-foreground">
        {metrics.activePolicies} <span class="text-xs text-muted-foreground font-normal">/ {metrics.totalPolicies}{isZh ? ' 条' : ''}</span>
      </span>
    </div>
    <div class="p-3 rounded-lg bg-card border border-border flex flex-col gap-1">
      <span class="text-xs text-muted-foreground">{isZh ? '月度预估受影响数据' : 'Est. Monthly Rows'}</span>
      <span class="text-xl font-bold text-primary font-mono">
        {isZh ? `${(metrics.totalEstimatedRows / 10000).toFixed(1)} 万行` : `${(metrics.totalEstimatedRows / 1000).toFixed(1)}K rows`}
      </span>
    </div>
    <div class="p-3 rounded-lg bg-card border border-border flex flex-col gap-1">
      <span class="text-xs text-muted-foreground">{isZh ? '预计释放线上存储' : 'Est. Hot Storage Freed'}</span>
      <span class="text-xl font-bold text-success dark:text-success font-mono">
        {metrics.totalEstimatedStorageGb} GB
      </span>
    </div>
    <div class="p-3 rounded-lg bg-card border border-border flex flex-col gap-1">
      <span class="text-xs text-muted-foreground">{isZh ? '转存入冷存储体量' : 'Cold Storage Tiered'}</span>
      <span class="text-xl font-bold text-foreground font-mono">
        {metrics.archivedToColdStorageGb} GB
      </span>
    </div>
  </div>

  <!-- Filters & Search -->
  <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
    <div class="relative flex-1 max-w-sm">
      <input
        type="text"
        bind:value={searchQuery}
        placeholder={isZh ? '搜索策略名称、对应数据资源...' : 'Search policy name or resource...'}
        class="w-full px-3 py-2 ps-8 rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
      />
      <svg class="w-3.5 h-3.5 absolute start-2.5 top-2.5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    </div>

    <div class="flex items-center gap-2">
      <select
        bind:value={filterAction}
        class="px-2.5 py-2 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
      >
        <option value="ALL">{isZh ? '全部处置策略' : 'All Actions'}</option>
        <option value="archive_cold_storage">{isZh ? '冷存储归档' : 'Cold Storage'}</option>
        <option value="hard_delete">{isZh ? '物理安全销毁' : 'Hard Delete'}</option>
        <option value="mask_and_archive">{isZh ? '脱敏后归档' : 'Mask & Archive'}</option>
        <option value="soft_delete">{isZh ? '软删除标记' : 'Soft Delete'}</option>
      </select>
    </div>
  </div>

  <!-- Policies Table -->
  <div class="rounded-md border border-border bg-card overflow-hidden text-xs">
    <table class="w-full border-collapse">
      <thead>
        <tr class="bg-muted/40 border-b border-border text-muted-foreground font-semibold">
          <th class="p-3 text-start">{isZh ? '策略名称 / 资源' : 'Policy / Resource'}</th>
          <th class="p-3 text-center">{isZh ? '留存期限' : 'Retention'}</th>
          <th class="p-3 text-start">{isZh ? '到期处置动作' : 'Action'}</th>
          <th class="p-3 text-start">{isZh ? '归档存储 / 过滤条件' : 'Storage / Filter'}</th>
          <th class="p-3 text-end">{isZh ? '预估数据量' : 'Est. Volume'}</th>
          <th class="p-3 text-center">{isZh ? '状态' : 'Status'}</th>
          <th class="p-3 text-end">{isZh ? '操作' : 'Operations'}</th>
        </tr>
      </thead>
      <tbody>
        {#if filteredPolicies.length === 0}
          <tr>
            <td colspan="7" class="p-8 text-center text-muted-foreground">{isZh ? '没有找到匹配的数据生命周期策略' : 'No matching data retention policies found'}</td>
          </tr>
        {:else}
          {#each filteredPolicies as item (item.id)}
            <tr class="border-b border-border/60 hover:bg-muted/20 transition-colors">
              <td class="p-3">
                <div class="flex flex-col gap-0.5">
                  <span class="font-semibold text-foreground">{item.name}</span>
                  <span class="text-[11px] font-mono text-muted-foreground">Resource: {item.resource}</span>
                </div>
              </td>
              <td class="p-3 text-center font-mono font-bold text-foreground">
                {item.retentionDays} {isZh ? '天' : 'd'}
              </td>
              <td class="p-3">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-medium border {getActionBadge(item.action)}">
                  {getActionLabel(item.action)}
                </span>
              </td>
              <td class="p-3">
                <div class="flex flex-col gap-0.5 max-w-xs font-mono text-[10px] text-muted-foreground">
                  {#if item.targetStorage}
                    <span class="truncate">{isZh ? '存储:' : 'Storage:'} {item.targetStorage}</span>
                  {/if}
                  {#if item.filterCondition}
                    <span class="truncate">{isZh ? '过滤:' : 'Filter:'} {item.filterCondition}</span>
                  {/if}
                </div>
              </td>
              <td class="p-3 text-end font-mono">
                <div class="flex flex-col items-end">
                  <span class="text-foreground">{item.estimatedRows.toLocaleString()} {isZh ? '行' : 'rows'}</span>
                  <span class="text-[10px] text-muted-foreground">{isZh ? `约 ${(item.estimatedStorageMb / 1024).toFixed(2)} GB` : `~${(item.estimatedStorageMb / 1024).toFixed(2)} GB`}</span>
                </div>
              </td>
              <td class="p-3 text-center">
                <button
                  type="button"
                  onclick={() => toggleStatus(item)}
                  class="text-[11px] px-2 py-0.5 rounded font-medium transition-colors {item.status === 'active' ? 'bg-success/15 text-success dark:text-success' : 'bg-muted text-muted-foreground'}"
                >
                  {item.status === 'active' ? (isZh ? '已生效' : 'Active') : item.status === 'draft' ? (isZh ? '草稿' : 'Draft') : (isZh ? '已暂停' : 'Paused')}
                </button>
              </td>
              <td class="p-3 text-end">
                <div class="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onclick={() => handleTriggerManual(item)}
                    class="px-2 py-1 rounded border border-border bg-muted/40 hover:bg-muted text-foreground transition-colors"
                  >
                    {isZh ? '测试执行' : 'Dry Run'}
                  </button>
                  <button
                    type="button"
                    onclick={() => openEditModal(item)}
                    class="px-2 py-1 rounded text-primary hover:bg-primary/10 transition-colors"
                  >
                    {isZh ? '编辑' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onclick={() => deletePolicy(item.id)}
                    class="px-2 py-1 rounded text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    {isZh ? '删除' : 'Delete'}
                  </button>
                </div>
              </td>
            </tr>
          {/each}
        {/if}
      </tbody>
    </table>
  </div>

  <!-- Create / Edit Modal -->
  {#if isEditing}
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-[var(--svadmin-mask,color-mix(in_oklab,var(--foreground)_45%,transparent))] p-4">
      <div class="w-full max-w-md rounded-md bg-card border border-border p-6 shadow-xl flex flex-col gap-4 text-foreground text-xs">
        <div class="flex items-center justify-between pb-2 border-b border-border">
          <h3 class="font-bold text-sm text-foreground">
            {editId.startsWith('ret-') && editName === ''
              ? (isZh ? '新建数据生命周期规则' : 'Create Retention Policy')
              : (isZh ? '编辑数据生命周期规则' : 'Edit Retention Policy')}
          </h3>
          <button type="button" onclick={() => (isEditing = false)} aria-label={isZh ? '关闭弹窗' : 'Close dialog'} class="text-muted-foreground hover:text-foreground">✕</button>
        </div>

        <div class="flex flex-col gap-3">
          <div class="flex flex-col gap-1">
            <label for="policy-name-input" class="font-semibold text-foreground">{isZh ? '规则名称' : 'Policy Name'}</label>
            <input
              id="policy-name-input"
              type="text"
              bind:value={editName}
              placeholder={isZh ? '例如：系统操作日志定期冷存储归档' : 'e.g. Archive system audit logs to cold storage'}
              class="px-2.5 py-1.5 rounded border border-border bg-background text-foreground"
            />
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div class="flex flex-col gap-1">
              <label for="policy-resource-input" class="font-semibold text-foreground">{isZh ? '目标数据资源 (Resource)' : 'Target Resource'}</label>
              <input
                id="policy-resource-input"
                type="text"
                bind:value={editResource}
                placeholder="audit_logs"
                class="px-2.5 py-1.5 rounded border border-border bg-background text-foreground font-mono"
              />
            </div>
            <div class="flex flex-col gap-1">
              <label for="policy-days-input" class="font-semibold text-foreground">{isZh ? '保留期限 (天数)' : 'Retention Days'}</label>
              <input
                id="policy-days-input"
                type="number"
                bind:value={editDays}
                min="1"
                class="px-2.5 py-1.5 rounded border border-border bg-background text-foreground font-mono"
              />
            </div>
          </div>

          <div class="flex flex-col gap-1">
            <label for="policy-action-select" class="font-semibold text-foreground">{isZh ? '到期处置动作' : 'Expiration Action'}</label>
            <select
              id="policy-action-select"
              bind:value={editAction}
              class="px-2.5 py-1.5 rounded border border-border bg-background text-foreground"
            >
              <option value="archive_cold_storage">{isZh ? '冷存储归档 (转存至 S3 Glacier / OSS 冷存)' : 'Cold Storage (Archive to S3 Glacier / OSS)'}</option>
              <option value="hard_delete">{isZh ? '物理安全擦除 (不可恢复的物理销毁)' : 'Hard Delete (Irreversible permanent erasure)'}</option>
              <option value="mask_and_archive">{isZh ? '脱敏后归档 (擦除敏感信息保留统计属性)' : 'Mask & Archive (Redact PII before archiving)'}</option>
              <option value="soft_delete">{isZh ? '软删除标记 (保留数据记录打上 deleted 标记)' : 'Soft Delete (Mark records as deleted)'}</option>
            </select>
          </div>

          {#if editAction === 'archive_cold_storage' || editAction === 'mask_and_archive'}
            <div class="flex flex-col gap-1">
              <label for="policy-storage-input" class="font-semibold text-foreground">{isZh ? '归档目标存储路径' : 'Archive Storage Path'}</label>
              <input
                id="policy-storage-input"
                type="text"
                bind:value={editTargetStorage}
                placeholder="s3://corp-compliance-vault/archive/"
                class="px-2.5 py-1.5 rounded border border-border bg-background text-foreground font-mono"
              />
            </div>
          {/if}

          <div class="flex flex-col gap-1">
            <label for="policy-filter-input" class="font-semibold text-foreground">{isZh ? '条件过滤器 (可选 SQL/DSL 表达式)' : 'Filter Condition (Optional SQL/DSL)'}</label>
            <input
              id="policy-filter-input"
              type="text"
              bind:value={editCondition}
              placeholder="event_level != 'CRITICAL'"
              class="px-2.5 py-1.5 rounded border border-border bg-background text-foreground font-mono"
            />
          </div>
        </div>

        {#if validationError}<p role="alert" class="text-destructive">{validationError}</p>{/if}
        <div class="flex items-center justify-end gap-2 pt-3 border-t border-border">
          <button type="button" onclick={() => (isEditing = false)} class="px-3 py-1.5 rounded border border-border bg-card">{isZh ? '取消' : 'Cancel'}</button>
          <button type="button" onclick={savePolicy} class="px-3 py-1.5 rounded bg-primary text-primary-foreground font-semibold">{isZh ? '保存规则' : 'Save Policy'}</button>
        </div>
      </div>
    </div>
  {/if}
</div>
