<script lang="ts">
  import { onMount } from 'svelte';
  import {
    FolderKanban,
    Download,
    Upload,
    Check,
    Trash2,
    Layers,
    Plus,
    X,
  } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';
  import type { DashboardGridItem } from './DashboardGridLayout.svelte';

  const i18n = useTranslation();

  export interface DashboardPreset {
    id: string;
    name: string;
    description?: string | undefined;
    isDefault?: boolean | undefined;
    role?: string | undefined;
    updatedAt?: string | undefined;
    items: DashboardGridItem[];
  }

  export interface DashboardLayoutStorageProps {
    currentPresetId?: string | undefined;
    presets?: DashboardPreset[] | undefined;
    currentLayout?: DashboardGridItem[] | undefined;
    storageKey?: string | undefined;
    class?: string | undefined;
    onSelectPreset?: ((preset: DashboardPreset) => void) | undefined;
    onSaveCurrentAsPreset?: ((name: string, description?: string) => void) | undefined;
    onDeletePreset?: ((presetId: string) => void) | undefined;
    onExportLayout?: (() => void) | undefined;
    onImportPresets?: ((presets: DashboardPreset[]) => void) | undefined;
  }

  function createDefaultPresets(zh: boolean): DashboardPreset[] {
    if (zh) {
      return [
        {
          id: 'preset-exec-01',
          name: '高管经营全景大屏',
          description: '重点监控季度 GMV、企业客户留存、活跃租户与网关可用率',
          isDefault: true,
          role: 'CEO / 高管',
          updatedAt: '2026-11-12 10:00',
          items: [
            { id: 'w1', title: '季度 GMV 营收', w: 4, h: 2, widgetType: 'kpi', metricValue: '¥48.2M' },
            { id: 'w2', title: '付费企业租户数', w: 4, h: 2, widgetType: 'kpi', metricValue: '1,420 家' },
            { id: 'w3', title: 'SLA 可用率', w: 4, h: 2, widgetType: 'kpi', metricValue: '99.98%' },
            { id: 'w4', title: '全链路业务趋势', w: 12, h: 4, widgetType: 'chart' },
          ],
        },
        {
          id: 'preset-fin-02',
          name: '财务月结与对账大屏',
          description: '聚焦大额采购单审批、资金划转链路与税务发票导出',
          isDefault: false,
          role: '财务总监',
          updatedAt: '2026-11-11 16:30',
          items: [
            { id: 'w5', title: '待清算资金总额', w: 6, h: 2, widgetType: 'kpi', metricValue: '¥8,320,000' },
            { id: 'w6', title: '双人复核工单池', w: 6, h: 2, widgetType: 'kpi', metricValue: '14 笔' },
            { id: 'w7', title: '待核对采购明细表', w: 12, h: 4, widgetType: 'table' },
          ],
        },
        {
          id: 'preset-sre-03',
          name: 'SRE 集群故障监控看板',
          description: '多活可用区健康状态、慢查询日志与容量告警预测',
          isDefault: false,
          role: '运维架构师',
          updatedAt: '2026-11-10 18:20',
          items: [
            { id: 'w8', title: '网关实时吞吐', w: 6, h: 2, widgetType: 'kpi', metricValue: '14.2K QPS' },
            { id: 'w9', title: 'P99 响应延迟', w: 6, h: 2, widgetType: 'kpi', metricValue: '18ms' },
            { id: 'w10', title: '实时日志尾部流', w: 12, h: 4, widgetType: 'log' },
          ],
        },
      ];
    }
    return [
      {
        id: 'preset-exec-01',
        name: 'Executive Overview',
        description: 'Monitor quarterly GMV, enterprise retention, active tenants, and gateway SLA',
        isDefault: true,
        role: 'Executive',
        updatedAt: '2026-11-12 10:00',
        items: [
          { id: 'w1', title: 'Quarterly GMV', w: 4, h: 2, widgetType: 'kpi', metricValue: '$6.8M' },
          { id: 'w2', title: 'Paying Tenants', w: 4, h: 2, widgetType: 'kpi', metricValue: '1,420' },
          { id: 'w3', title: 'SLA Availability', w: 4, h: 2, widgetType: 'kpi', metricValue: '99.98%' },
          { id: 'w4', title: 'End-to-End Business Trend', w: 12, h: 4, widgetType: 'chart' },
        ],
      },
      {
        id: 'preset-fin-02',
        name: 'Finance Reconciliation',
        description: 'Focus on high-value purchase approvals, settlement pipelines, and tax invoices',
        isDefault: false,
        role: 'Finance Director',
        updatedAt: '2026-11-11 16:30',
        items: [
          { id: 'w5', title: 'Pending Settlement', w: 6, h: 2, widgetType: 'kpi', metricValue: '$1,180,000' },
          { id: 'w6', title: 'Dual-Review Queue', w: 6, h: 2, widgetType: 'kpi', metricValue: '14' },
          { id: 'w7', title: 'Purchase Reconciliation Table', w: 12, h: 4, widgetType: 'table' },
        ],
      },
      {
        id: 'preset-sre-03',
        name: 'SRE Cluster Observability',
        description: 'Multi-region health checks, slow query logs, and capacity forecasts',
        isDefault: false,
        role: 'SRE Lead',
        updatedAt: '2026-11-10 18:20',
        items: [
          { id: 'w8', title: 'Gateway Throughput', w: 6, h: 2, widgetType: 'kpi', metricValue: '14.2K QPS' },
          { id: 'w9', title: 'P99 Latency', w: 6, h: 2, widgetType: 'kpi', metricValue: '18ms' },
          { id: 'w10', title: 'Live Log Tail', w: 12, h: 4, widgetType: 'log' },
        ],
      },
    ];
  }

  let {
    currentPresetId = $bindable('preset-exec-01'),
    presets: presetsProp = $bindable<DashboardPreset[] | undefined>(undefined),
    currentLayout = [],
    storageKey,
    class: className = '',
    onSelectPreset,
    onSaveCurrentAsPreset,
    onDeletePreset,
    onExportLayout,
    onImportPresets,
  }: DashboardLayoutStorageProps = $props();

  let isSavingNew = $state(false);
  let newPresetName = $state('');
  let newPresetDesc = $state('');
  let importError = $state<string | null>(null);
  let fileInputEl = $state<HTMLInputElement | null>(null);
  let localCustomPresets = $state<DashboardPreset[] | null>(null);

  const isZh = $derived(i18n.locale?.startsWith('zh') ?? false);
  const presets = $derived(presetsProp ?? localCustomPresets ?? createDefaultPresets(isZh));
  let activePreset = $derived(
    presets.find((p) => p.id === currentPresetId) ?? presets[0]
  );

  function isValidPresetList(list: unknown): list is DashboardPreset[] {
    return (
      Array.isArray(list) &&
      list.every(
        (item) =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as DashboardPreset).id === 'string' &&
              typeof (item as DashboardPreset).name === 'string' &&
              Array.isArray((item as DashboardPreset).items),
          ),
      )
    );
  }

  function persistToStorage(nextPresets: DashboardPreset[], nextId: string) {
    if (!storageKey || typeof window === 'undefined') return;
    try {
      window.localStorage?.setItem(
        storageKey,
        JSON.stringify({ currentPresetId: nextId, presets: nextPresets }),
      );
    } catch {
      // Ignore quota / security errors in restricted storage environments
    }
  }

  function commitPresets(nextPresets: DashboardPreset[], nextId = currentPresetId) {
    localCustomPresets = nextPresets;
    presetsProp = nextPresets;
    currentPresetId = nextId;
    persistToStorage(nextPresets, nextId);
  }

  onMount(() => {
    if (!storageKey || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage?.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { currentPresetId?: unknown; presets?: unknown } | null;
      if (!parsed || typeof parsed !== 'object') return;
      if (isValidPresetList(parsed.presets) && parsed.presets.length > 0) {
        const firstId = parsed.presets[0]?.id;
        const nextId =
          typeof parsed.currentPresetId === 'string' &&
          parsed.presets.some((p) => p.id === parsed.currentPresetId)
            ? parsed.currentPresetId
            : (firstId ?? currentPresetId);
        localCustomPresets = parsed.presets;
        presetsProp = parsed.presets;
        currentPresetId = nextId;
      } else if (typeof parsed.currentPresetId === 'string') {
        currentPresetId = parsed.currentPresetId;
      }
    } catch {
      // Ignore malformed JSON in localStorage
    }
  });

  function handleSelect(preset: DashboardPreset) {
    currentPresetId = preset.id;
    persistToStorage(presets, preset.id);
    onSelectPreset?.(preset);
  }

  function handleConfirmSave() {
    if (!newPresetName.trim()) return;
    const name = newPresetName.trim();
    const desc = newPresetDesc.trim();
    const id = `preset-custom-${Date.now()}`;
    const newPreset: DashboardPreset = {
      id,
      name,
      description: desc || (isZh ? '用户自定义大屏排版方案' : 'Custom dashboard layout preset'),
      isDefault: false,
      role: isZh ? '自定义方案' : 'Custom',
      updatedAt: isZh ? '刚刚' : 'Just now',
      items: currentLayout.length > 0 ? [...currentLayout] : (activePreset ? [...activePreset.items] : []),
    };

    const nextPresets = [...presets, newPreset];
    commitPresets(nextPresets, id);
    newPresetName = '';
    newPresetDesc = '';
    isSavingNew = false;
    onSaveCurrentAsPreset?.(name, desc);
  }

  function handleDelete(id: string) {
    const nextPresets = presets.filter((p) => p.id !== id);
    const first = nextPresets[0];
    const nextId = currentPresetId === id && first ? first.id : currentPresetId;
    commitPresets(nextPresets, nextId);
    if (currentPresetId !== id && first) {
      // Keep selection unchanged
    } else if (first && nextId === first.id) {
      onSelectPreset?.(first);
    }
    onDeletePreset?.(id);
  }

  function handleExportJson() {
    const payload = JSON.stringify({ currentPresetId, presets }, null, 2);
    if (typeof document !== 'undefined' && typeof URL.createObjectURL === 'function') {
      try {
        const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'dashboard-presets.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } catch {
        // Ignore download API errors in restricted test environments
      }
    }
    onExportLayout?.();
  }

  async function handleImportFile(event: Event) {
    importError = null;
    const input = event.currentTarget as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText) as unknown;
      const incomingRaw = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { presets?: unknown }).presets)
          ? (parsed as { presets: unknown[] }).presets
          : null;
      if (!incomingRaw) {
        importError = isZh ? '无效的布局 JSON 文件格式' : 'Invalid dashboard preset JSON format';
        return;
      }
      const validIncoming = incomingRaw.filter(
        (item): item is DashboardPreset =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as DashboardPreset).id === 'string' &&
              typeof (item as DashboardPreset).name === 'string' &&
              Array.isArray((item as DashboardPreset).items),
          ),
      );
      if (validIncoming.length === 0) {
        importError = isZh ? '未找到有效的大屏预设方案' : 'No valid dashboard presets found';
        return;
      }
      const merged = new Map<string, DashboardPreset>(presets.map((p) => [p.id, p]));
      for (const preset of validIncoming) {
        merged.set(preset.id, preset);
      }
      const nextPresets = Array.from(merged.values());
      const firstImported = validIncoming[0];
      commitPresets(nextPresets, firstImported ? firstImported.id : currentPresetId);
      onImportPresets?.(validIncoming);
    } catch {
      importError = isZh ? 'JSON 解析失败，请检查文件内容' : 'Failed to parse JSON file';
    } finally {
      if (input) input.value = '';
    }
  }
</script>

<div
  class={cn('w-full rounded-md border border-border bg-card text-foreground shadow-sm flex flex-col p-4 gap-3', className)}
  data-svadmin-component="dashboard-layout-storage"
>
  <!-- 预设方案头部 -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
    <div class="flex items-center gap-2">
      <FolderKanban class="w-4 h-4 text-primary" />
      <span class="text-xs font-semibold text-foreground tracking-tight">
        {isZh ? '大屏排版预设方案库' : 'Dashboard Layout Presets'}
      </span>
      <span class="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border">
        {isZh ? `${presets.length} 个方案` : `${presets.length} presets`}
      </span>
    </div>

    <!-- 方案操作 -->
    <div class="flex items-center gap-1.5">
      <Button
        variant="outline"
        size="sm"
        class="h-7 text-xs gap-1"
        onclick={() => (isSavingNew = !isSavingNew)}
      >
        <Plus class="w-3 h-3 text-primary" />
        <span>{isZh ? '另存为方案' : 'Save Preset'}</span>
      </Button>

      <input
        bind:this={fileInputEl}
        type="file"
        accept="application/json,.json"
        class="hidden"
        data-layout-import-input
        onchange={handleImportFile}
      />
      <Button
        variant="ghost"
        size="sm"
        class="h-7 text-xs gap-1 text-muted-foreground"
        data-layout-import-btn
        onclick={() => fileInputEl?.click()}
      >
        <Upload class="w-3 h-3" />
        <span>{isZh ? '导入 JSON' : 'Import JSON'}</span>
      </Button>

      <Button
        variant="ghost"
        size="sm"
        class="h-7 text-xs gap-1 text-muted-foreground"
        data-layout-export-btn
        onclick={handleExportJson}
      >
        <Download class="w-3 h-3" />
        <span>{isZh ? '导出 JSON' : 'Export JSON'}</span>
      </Button>
    </div>
  </div>

  {#if importError}
    <div class="rounded border border-destructive/40 bg-destructive/10 px-3 py-1.5 text-xs text-destructive" role="alert" data-layout-import-error>
      {importError}
    </div>
  {/if}

  <!-- 新增预设输入条 -->
  {#if isSavingNew}
    <div class="p-3 rounded-md border border-primary/30 bg-primary/5 flex flex-col gap-2 animate-in fade-in-0 duration-150">
      <div class="flex items-center justify-between">
        <span class="text-xs font-semibold text-foreground">
          {isZh ? '另存当前画布为新大屏方案' : 'Save current canvas as new preset'}
        </span>
        <button
          type="button"
          class="text-muted-foreground hover:text-foreground"
          aria-label={isZh ? '关闭保存表单' : 'Close save preset form'}
          onclick={() => (isSavingNew = false)}
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>

      <div class="flex flex-col sm:flex-row items-center gap-2">
        <input
          type="text"
          bind:value={newPresetName}
          placeholder={isZh ? '输入大屏方案名称 (如：双十一作战指挥大屏)…' : 'Enter preset name (e.g. Ops Command Center)…'}
          class="w-full sm:flex-1 px-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <input
          type="text"
          bind:value={newPresetDesc}
          placeholder={isZh ? '方案简要说明 (可选)…' : 'Optional description…'}
          class="w-full sm:w-64 px-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
        <Button
          variant="default"
          size="sm"
          class="h-8 text-xs px-3 bg-primary text-primary-foreground shrink-0 w-full sm:w-auto"
          disabled={!newPresetName.trim()}
          onclick={handleConfirmSave}
        >
          {isZh ? '保存方案' : 'Save Preset'}
        </Button>
      </div>
    </div>
  {/if}

  <!-- 预设方案卡片网格 -->
  <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
    {#each presets as preset (preset.id)}
      {@const isActive = preset.id === currentPresetId}
      <div
        class={cn(
          'p-3 rounded-md border text-start transition-all duration-150 flex flex-col justify-between gap-2 relative',
          isActive
            ? 'border-primary/50 bg-primary/5 shadow-xs'
            : 'border-border bg-card hover:border-border/80 hover:bg-muted/30'
        )}
      >
        <div class="flex items-start justify-between gap-1.5">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="text-xs font-semibold text-foreground truncate">{preset.name}</span>
            {#if preset.isDefault}
              <span class="text-[9px] px-1 py-0.2 rounded bg-primary/10 text-primary border border-primary/20 shrink-0 font-medium">
                {isZh ? '默认' : 'Default'}
              </span>
            {/if}
          </div>

          <div class="flex items-center gap-1 shrink-0">
            {#if !preset.isDefault}
              <button
                type="button"
                class="p-0.5 rounded text-muted-foreground hover:text-destructive transition-colors"
                title={isZh ? '删除方案' : 'Delete preset'}
                aria-label={isZh ? `删除方案 ${preset.name}` : `Delete preset ${preset.name}`}
                onclick={(e) => {
                  e.stopPropagation();
                  handleDelete(preset.id);
                }}
              >
                <Trash2 class="w-3 h-3" />
              </button>
            {/if}
          </div>
        </div>

        {#if preset.description}
          <p class="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
            {preset.description}
          </p>
        {/if}

        <div class="flex items-center justify-between pt-1 border-t border-border/40 text-[10px] text-muted-foreground">
          <span class="flex items-center gap-1">
            <Layers class="w-3 h-3" />
            {isZh ? `${preset.items.length} 个小部件` : `${preset.items.length} widgets`}
          </span>

          <Button
            variant={isActive ? 'default' : 'outline'}
            size="sm"
            class="h-6 text-[11px] px-2"
            disabled={isActive}
            onclick={() => handleSelect(preset)}
          >
            {#if isActive}
              <Check class="w-3 h-3 me-1" />
              <span>{isZh ? '当前使用中' : 'Active'}</span>
            {:else}
              <span>{isZh ? '应用此布局' : 'Apply Layout'}</span>
            {/if}
          </Button>
        </div>
      </div>
    {/each}
  </div>
</div>
