<script lang="ts">
  import { captureAdminContext, getLogoutVersion } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { onDestroy, untrack } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { resolveSurfaceSourceData } from '../binding.js';
  import { defaultSurfaceCatalog } from '../catalog.js';
  import type { SurfacePendingWidget } from '../dsl.js';
  import type { SurfaceDroppedWidget } from '../dsl-resilience.js';
  import {
    executeSurfaceMutation,
    type SurfaceMutationApprovalDecision,
    type SurfaceMutationApprovalRequest,
    type SurfaceMutationBinding,
    type SurfaceMutationResult,
  } from '../mutations.js';
  import { createSurfaceWidgetMemoizer, sanitizeWidgetPropsForStreaming } from '../openui-render-isolation.js';
  import {
    getSurfaceTelemetryBus,
    packSurfaceGridOrphanSpans,
    type PendingWidgetPropSlotsSnapshot,
  } from '../openui-telemetry-canvas.js';
  import type { PartialStreamingWidgetSnapshot } from '../streaming-partial.js';
  import { formatWidgetMentionToken, type SurfaceWidgetInspectPayload } from '../surgical-patch.js';
  import {
    coerceSurfaceParamValue,
    isSurfaceWidgetVisible,
    resolveParameterizedSurfaceSpec,
    resolveSurfaceInteractionParamPatch,
    type SurfaceParamBindingsSpec,
    type SurfaceParamDefinition,
    type SurfaceParamValues,
  } from '../reactive-params.js';
  import { projectInteractionValues, type SurfaceInteractionEvent } from '../interactions.js';
  import type { SurfaceRenderCatalog } from '../catalog.js';
  import { loadSurfaceSource } from '../runtime.js';
  import { resolveSurfaceMessages } from '../localization.js';
  import type { SurfaceMessages } from '../localization.js';
  import {
    SURFACE_LIMITS,
    type SurfaceDataError, type SurfaceDataProvider, type SurfacePolicy, type SurfaceWidget,
    type SurfaceSourceDataState, type SurfaceValidationIssue, type SurfaceWidgetDataState, type JsonObject, type JsonPrimitive, type JsonValue,
  } from '../types.js';
  import { validateSurfaceSpec } from '../validation.js';
  import { createSurfaceSourceCache, sameSourceIdentity, snapshotSurfaceSource } from '../source-cache.js';
  import type { SurfaceSourceRequest } from '../source-cache.js';
  import SurfaceWidgetBoundary from './SurfaceWidgetBoundary.svelte';
  import SurfacePartialWidget from './SurfacePartialWidget.svelte';
  import { computeSurfaceWidgetAstHash, createThrottledSurfaceAriaLiveAnnouncer } from '../openui-streaming-a11y.js';
  import { surfaceMetric } from '../recipes.js';
  import '../styles.css';
  import { withoutSurfaceAppearance } from '../workflows/catalog.js';

  function appearanceClasses(props: JsonObject): string {
    const appearance = props['appearance'] as { tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' } | undefined;
    if (!appearance) return '';
    const classes = surfaceMetric({ tone: appearance.tone });
    return `surface-appearance rounded-xl border-y border-e border-border border-s-solid bg-card ${classes.root} ${classes.card}`;
  }

  export type SurfaceRendererError =
    | { readonly type: 'validation'; readonly issues: readonly SurfaceValidationIssue[] }
    | { readonly type: 'data'; readonly error: SurfaceDataError };

  export interface SurfaceRendererProps {
    readonly spec: unknown;
    readonly policy: SurfacePolicy;
    readonly catalog?: SurfaceRenderCatalog;
    readonly dataProvider?: SurfaceDataProvider;
    /** 流式渐进生成期间尚未到达的前向引用插槽，渲染为无副作用的栅格骨架占位。 */
    readonly pendingWidgets?: readonly SurfacePendingWidget[];
    /** 流式容错隔离出的单个异常组件插槽，渲染为局部非崩溃诊断占位卡。 */
    readonly droppedWidgets?: readonly SurfaceDroppedWidget[];
    /** 单组件内部半闭合流式列/字段快照（Intra-Widget Partial Prop Streaming）。 */
    readonly partialWidget?: PartialStreamingWidgetSnapshot | null;
    /** 尾部正在流式生成的位置参数就绪度快照，用于渲染槽位级局部微骨架。 */
    readonly pendingPropSlots?: PendingWidgetPropSlotsSnapshot | null;
    /** 开启 12 列网格尾行孤儿卡片自动跨列平衡，消除残行空白。 */
    readonly autoPackOrphans?: boolean;
    /** 受策略白名单与可选 HITL 审批约束的表单写回绑定映射（key 为 widgetId）。 */
    readonly mutationBindings?: Readonly<Record<string, SurfaceMutationBinding>>;
    readonly onMutationApproval?: (
      request: SurfaceMutationApprovalRequest,
    ) => SurfaceMutationApprovalDecision | Promise<SurfaceMutationApprovalDecision>;
    readonly onMutationResult?: (widgetId: string, result: SurfaceMutationResult) => void;
    /** 受策略白名单约束的客户端本地响应式参数绑定（免模型重查）。 */
    readonly paramBindings?: SurfaceParamBindingsSpec;
    /** 受控参数值；未提供时使用内部本地状态与默认值。 */
    readonly paramValues?: SurfaceParamValues;
    readonly onParamChange?: (nextValues: SurfaceParamValues) => void;
    /** 可信宿主的用户/租户/授权会话标识；禁止使用凭证或模型提供的值。 */
    readonly scopeKey?: string;
    /** 与独立增量加载接口保持兼容；任一作用域标识变化都会清空状态。 */
    readonly dataScopeKey?: string | number;
    readonly locale?: string;
    readonly messages?: Partial<SurfaceMessages>;
    readonly class?: string;
    readonly onError?: (error: SurfaceRendererError) => void;
    /** 宿主注册后，只读组件才发出选择事件；库本身不执行任何后续操作。 */
    readonly onInteraction?: (event: SurfaceInteractionEvent) => void;
    /** 开启 Point-and-Ask 节点拾取模式，点击任意组件生成 `@widget:<id>` 手术刀式局部协同引用。 */
    readonly inspectMode?: boolean;
    readonly selectedWidgetId?: string | null;
    readonly onInspectWidget?: (payload: SurfaceWidgetInspectPayload) => void;
    readonly initialFormValues?: Readonly<Record<string, JsonValue>>;
    readonly onFormValuesChange?: (
      values: Record<string, JsonValue>,
      dirtyFields: readonly string[],
    ) => void;
  }

  type RenderSlot =
    | { readonly kind: 'widget'; readonly key: string; readonly widget: SurfaceWidget }
    | { readonly kind: 'pending'; readonly key: string; readonly pending: SurfacePendingWidget }
    | { readonly kind: 'dropped'; readonly key: string; readonly dropped: SurfaceDroppedWidget };

  let {
    spec, policy, catalog = defaultSurfaceCatalog, dataProvider,
    pendingWidgets = [], droppedWidgets = [], partialWidget = null,
    pendingPropSlots = null, autoPackOrphans = false,
    mutationBindings, onMutationApproval, onMutationResult,
    paramBindings, paramValues, onParamChange,
    scopeKey = '', dataScopeKey,
    locale, messages, class: className = '', onError, onInteraction,
    inspectMode = false, selectedWidgetId = null, onInspectWidget,
    initialFormValues, onFormValuesChange,
  }: SurfaceRendererProps = $props();

  const adminContext = captureAdminContext();
  const i18n = useTranslation();
  const activeLocale = $derived(locale ?? i18n.locale);
  const activeMessages = $derived(resolveSurfaceMessages(activeLocale, messages));
  let internalParams = $state<Record<string, JsonPrimitive>>({});
  const effectiveParamValues = $derived.by<SurfaceParamValues>(() => {
    if (!paramBindings) return paramValues ?? internalParams;
    const merged: Record<string, JsonPrimitive> = {};
    for (const def of paramBindings.params) {
      merged[def.name] = def.defaultValue;
    }
    Object.assign(merged, internalParams);
    if (paramValues) Object.assign(merged, paramValues);
    return merged;
  });

  function updateLocalParam(def: SurfaceParamDefinition, raw: JsonPrimitive): void {
    const checked = coerceSurfaceParamValue(def, raw);
    if (!checked.ok) return;
    const next = { ...effectiveParamValues, [def.name]: checked.value };
    if (paramValues === undefined) {
      internalParams = next;
    }
    onParamChange?.(next);
  }

  // 统一呈现边界：错误状态只暴露本地化文案，宿主诊断仍留在 onError。
  function presentSurfaceData(data: SurfaceWidgetDataState): SurfaceWidgetDataState {
    if (data.status !== 'error') return data;
    const message = data.error.code === 'access_denied'
      ? activeMessages.accessDenied
      : data.error.code === 'provider_result_not_json' || data.error.code === 'binding_pointer_not_found'
        ? activeMessages.invalidData
        : activeMessages.providerUnavailable;
    return data.error.message === message
      ? data
      : { ...data, error: { ...data.error, message } };
  }
  const baseValidation = $derived(validateSurfaceSpec(spec, catalog, policy));
  const validation = $derived(
    baseValidation.ok && paramBindings
      ? resolveParameterizedSurfaceSpec(baseValidation.value, paramBindings, effectiveParamValues, catalog, policy)
      : baseValidation,
  );

  const widgetMemoizer = createSurfaceWidgetMemoizer();
  const stabilizedWidgets = $derived(
    validation.ok ? widgetMemoizer.stabilizeAll(validation.value.widgets) : [],
  );
  const widgetRegistrations = $derived(new Map(catalog.widgets.map((widget) => [widget.type, widget])));
  const widgetsById = $derived(
    new Map(stabilizedWidgets.map((w) => [w.id, w])),
  );
  const claimedChildIds = $derived.by<ReadonlySet<string>>(() => {
    if (!validation.ok) return new Set<string>();
    const claimed = new Set<string>();
    for (const widget of validation.value.widgets) {
      const reg = widgetRegistrations.get(widget.type);
      if (!reg?.getChildWidgetIds) continue;
      try {
        for (const id of reg.getChildWidgetIds(widget.props)) claimed.add(id);
      } catch {
        // 已由 validateSurfaceSpec 拦截
      }
    }
    return claimed;
  });

  const renderSlots: readonly RenderSlot[] = $derived.by(() => {
    if (!validation.ok) return [];
    const baseResolved = stabilizedWidgets.filter((w) => !claimedChildIds.has(w.id));
    const resolved = autoPackOrphans && pendingWidgets.length === 0 && droppedWidgets.length === 0
      ? packSurfaceGridOrphanSpans(baseResolved)
      : baseResolved;
    if (pendingWidgets.length === 0 && droppedWidgets.length === 0) {
      return resolved.map((widget): RenderSlot => ({ kind: 'widget', key: widget.id, widget }));
    }
    const specialBySlot = new Map<number, RenderSlot>();
    const trailingSlots: RenderSlot[] = [];
    for (const item of pendingWidgets) {
      const slot: RenderSlot = { kind: 'pending', key: `pending:${item.id}:${item.slotIndex}`, pending: item };
      if (Number.isInteger(item.slotIndex) && item.slotIndex >= 0 && !specialBySlot.has(item.slotIndex)) {
        specialBySlot.set(item.slotIndex, slot);
      } else {
        trailingSlots.push(slot);
      }
    }
    for (const item of droppedWidgets) {
      const slot: RenderSlot = { kind: 'dropped', key: `dropped:${item.ref}:${item.slotIndex}`, dropped: item };
      if (Number.isInteger(item.slotIndex) && item.slotIndex >= 0 && !specialBySlot.has(item.slotIndex)) {
        specialBySlot.set(item.slotIndex, slot);
      } else {
        trailingSlots.push(slot);
      }
    }
    const totalSlots = resolved.length + specialBySlot.size;
    const combined: RenderSlot[] = [];
    let resolvedCursor = 0;
    for (let slotIndex = 0; slotIndex < totalSlots; slotIndex += 1) {
      const special = specialBySlot.get(slotIndex);
      if (special) {
        combined.push(special);
      } else {
        const nextWidget = resolved[resolvedCursor++];
        if (nextWidget) {
          combined.push({ kind: 'widget', key: nextWidget.id, widget: nextWidget });
        }
      }
    }
    while (resolvedCursor < resolved.length) {
      const nextWidget = resolved[resolvedCursor++];
      if (nextWidget) combined.push({ kind: 'widget', key: nextWidget.id, widget: nextWidget });
    }
    trailingSlots.forEach((slot) => combined.push(slot));
    return combined;
  });

  function applyDirectMatchedParams(values: JsonObject): void {
    if (!paramBindings) return;
    const paramDefsByName = new Map(paramBindings.params.map((p) => [p.name, p]));
    let changed = false;
    const next = { ...effectiveParamValues };
    for (const [k, rawVal] of Object.entries(values)) {
      const def = paramDefsByName.get(k);
      if (!def) continue;
      if (rawVal === null || typeof rawVal === 'string' || typeof rawVal === 'number' || typeof rawVal === 'boolean') {
        const checked = coerceSurfaceParamValue(def, rawVal);
        if (checked.ok && next[def.name] !== checked.value) {
          next[def.name] = checked.value;
          changed = true;
        }
      }
    }
    if (changed) {
      if (paramValues === undefined) internalParams = next;
      onParamChange?.(next);
    }
  }

  function applyInteractionToParams(event: SurfaceInteractionEvent): void {
    if (!paramBindings) return;
    const patch = resolveSurfaceInteractionParamPatch(paramBindings, event, effectiveParamValues);
    if (!patch) return;
    const next = { ...effectiveParamValues, ...patch };
    if (paramValues === undefined) {
      internalParams = next;
    }
    onParamChange?.(next);
  }

  function widgetHasParamAction(widgetId: string, eventKind: 'select-record' | 'submit-values'): boolean {
    const widget = widgetsById.get(widgetId);
    if (eventKind === 'submit-values' && widget?.type === 'synced-line-chart') {
      const p = widget.props as Record<string, unknown>;
      if (typeof p['brushStartParam'] === 'string' || typeof p['brushEndParam'] === 'string') return true;
    }
    if (eventKind === 'submit-values' && widget) {
      const p = widget.props as Record<string, unknown>;
      if (
        (widget.type === 'segmented-filter' ||
          widget.type === 'filter-pills' ||
          widget.type === 'ranked-list' ||
          widget.type === 'tag-group' ||
          widget.type === 'checklist-card' ||
          widget.type === 'step-tracker' ||
          widget.type === 'search-box' ||
          widget.type === 'toggle-card' ||
          widget.type === 'tree-outline' ||
          widget.type === 'range-filter' ||
          widget.type === 'select-filter' ||
          widget.type === 'log-stream' ||
          widget.type === 'multi-select-filter' ||
          widget.type === 'approval-gate' ||
          widget.type === 'runbook-step-list' || widget.type === 'trace-span-waterfall' || widget.type === 'decision-matrix-card' || widget.type === 'date-preset-bar' || widget.type === 'filter-chip-bar' || widget.type === 'cohort-heatmap-card' || widget.type === 'dependency-graph-card' || widget.type === 'check-card-group' || widget.type === 'pivot-cross-tab' || widget.type === 'cascader-path-bar' || widget.type === 'gantt-milestone-track' || widget.type === 'transfer-bucket-card' || widget.type === 'diff-stat-summary' || widget.type === 'permission-matrix-card' || widget.type === 'breadcrumb-bar' || widget.type === 'schema-field-table' || widget.type === 'release-rollout-card' || widget.type === 'cost-breakdown-card' || widget.type === 'timeline-feed' || widget.type === 'audit-diff-card' || widget.type === 'environment-matrix' || widget.type === 'kanban-swimlane' || widget.type === 'feature-flag-table' || widget.type === 'api-endpoint-catalog' || widget.type === 'webhook-delivery-table' || widget.type === 'queue-backlog-card' || widget.type === 'compliance-control-table' || widget.type === 'certificate-expiry-table' || widget.type === 'migration-history-table' || widget.type === 'risk-matrix-card' || widget.type === 'tenant-isolation-card' || widget.type === 'dns-record-table' || widget.type === 'ab-experiment-card' || widget.type === 'sso-federation-card' || widget.type === 'replication-topology-table' || widget.type === 'finops-anomaly-card') &&
        typeof p['param'] === 'string' &&
        p['param'].length > 0
      ) {
        return true;
      }
      if ((widget.type === 'alert-banner' || widget.type === 'command-snippet' || widget.type === 'property-card' || widget.type === 'slo-burn-card' || widget.type === 'quota-usage-card' || widget.type === 'anomaly-alert-card' || widget.type === 'sla-countdown-card' || widget.type === 'release-rollout-card' || widget.type === 'rate-limit-gauge' || widget.type === 'incident-postmortem-card' || widget.type === 'secret-rotation-card' || widget.type === 'cron-job-schedule-card' || widget.type === 'backup-snapshot-table' || widget.type === 'connection-pool-gauge') && typeof p['actionParam'] === 'string' && p['actionParam'].length > 0) {
        return true;
      }
      if (widget.type === 'empty-placeholder' && typeof p['resetParam'] === 'string' && p['resetParam'].length > 0) {
        return true;
      }
      if (widget.type === 'action-bar' && Array.isArray(p['actions']) && p['actions'].length > 0) {
        return true;
      }
    }
    return Boolean(paramBindings?.actions?.some((a) => a.widgetId === widgetId && a.event === eventKind));
  }

  function widgetHasMutationBinding(widgetId: string): boolean {
    return Boolean(mutationBindings && Object.hasOwn(mutationBindings, widgetId));
  }

  function recordSelected(surfaceId: string, widgetId: string, sourceId: string | undefined, record: JsonObject): void {
    const actionSpan = getSurfaceTelemetryBus().startTimedSpan('surface.action', {
      action_type: 'select-record',
      widget_id: widgetId,
    });
    const event: SurfaceInteractionEvent = {
      type: 'select-record', surfaceId, widgetId, record,
      ...(sourceId === undefined ? {} : { sourceId }),
    };
    applyInteractionToParams(event);
    onInteraction?.(event);
    actionSpan.finish({ status: 'ok' });
  }

  function valuesSubmitted(surfaceId: string, widgetId: string, sourceId: string | undefined, values: JsonObject): void {
    const actionSpan = getSurfaceTelemetryBus().startTimedSpan('surface.action', {
      action_type: 'submit-values',
      widget_id: widgetId,
      form_scoped: true,
    });
    // 组件值同样属于不可信输入：重新校验并深拷贝后才交给参数总线、写回守卫或宿主。
    const projected = projectInteractionValues(values);
    if (projected === null) {
      actionSpan.finish({ status: 'error', errorMessage: 'invalid_interaction_projection' });
      return;
    }
    const event: SurfaceInteractionEvent = {
      type: 'submit-values', surfaceId, widgetId, values: projected,
      ...(sourceId === undefined ? {} : { sourceId }),
    };
    applyInteractionToParams(event);
    applyDirectMatchedParams(projected);
    onInteraction?.(event);
    actionSpan.finish({ status: 'ok' });
    const mBinding = mutationBindings && Object.hasOwn(mutationBindings, widgetId)
      ? mutationBindings[widgetId]
      : undefined;
    if (mBinding) {
      void (async () => {
        const mutSpan = getSurfaceTelemetryBus().startTimedSpan('surface.mutation', {
          widget_id: widgetId,
          resource: mBinding.resource,
          operation: mBinding.operation,
        });
        let targetProvider: SurfaceDataProvider | undefined = dataProvider;
        if (!targetProvider) {
          try {
            targetProvider = adminContext.getDataProviderForResource(mBinding.resource);
          } catch {
            targetProvider = undefined;
          }
        }
        const res = await executeSurfaceMutation({
          surfaceId,
          widgetId,
          binding: mBinding,
          values: projected,
          policy,
          dataProvider: targetProvider,
          ...(onMutationApproval ? { onRequestApproval: onMutationApproval } : {}),
        });
        mutSpan.finish({
          status: res.ok ? 'ok' : 'error',
          ...(!res.ok ? { errorMessage: res.code } : {}),
        });
        onMutationResult?.(widgetId, res);
        if (res.ok && !destroyed) {
          await refresh();
        }
      })();
    }
  }
  const sourceStates = new SvelteMap<string, SurfaceSourceDataState>();
  let destroyed = false;
  let previousScope: readonly unknown[] = [];
  let widgetScopeRevision = $state(0);
  const sessionIdentity = $derived([
    validation.ok ? validation.value.surfaceId : undefined,
    catalog.version, scopeKey, dataScopeKey, getLogoutVersion(),
    adminContext.tenantCacheKey?.__svadminTenant,
    adminContext.authProvider, adminContext.accessControlProvider,
  ]);
  // 复用 PR #428 的请求所有权与会话隔离实现，不维护第二套缓存。
  const sourceCache = createSurfaceSourceCache({
    // 缓存只保存原始 source 状态；本地化等呈现规则统一在渲染边界执行。
    set: (id, state) => { sourceStates.set(id, state); },
    remove: (id) => { sourceStates.delete(id); },
    onError: (state, diagnostic) => { onError?.({ type: 'data', error: diagnostic ?? state.error }); },
  }, { keepPreviousData: true });

  function providerError(sourceId: string): SurfaceSourceDataState {
    return { status: 'error', sourceId, error: {
      code: 'provider_failed', sourceId, message: activeMessages.providerUnavailable,
    } };
  }

  const sourceRequests: SurfaceSourceRequest[] = $derived.by(() => {
    if (!validation.ok) return [];
    const accessControl = adminContext.accessControlProvider;
    const scope = sessionIdentity;
    return validation.value.dataSources.map((source): SurfaceSourceRequest => {
      const resourcePolicy = Object.hasOwn(policy.resources, source.resource) ? policy.resources[source.resource] : undefined;
      if (!resourcePolicy) throw new Error(`Resource "${source.resource}" is not allowed`);
      const snapshot = snapshotSurfaceSource(source, resourcePolicy);
      let provider: SurfaceDataProvider | undefined;
      let providerFailure: unknown;
      try {
        provider = dataProvider ?? adminContext.getDataProviderForResource(source.resource);
      } catch (failure) { providerFailure = failure; }
      const identity = [snapshot.key, provider, provider?.getList, provider?.getOne, ...scope];
      const isCurrent = () => !destroyed && sourceRequests.some((request) =>
        request.id === snapshot.source.id && sameSourceIdentity(request.identity, identity));
      return {
        id: snapshot.source.id, identity, isCurrent,
        async load(isRequestCurrent, reportDiagnostic) {
          const querySpan = getSurfaceTelemetryBus().startTimedSpan('surface.query', {
            source_id: snapshot.source.id,
            resource: snapshot.source.resource,
            source_type: snapshot.source.type,
          });
          if (!provider) {
            querySpan.finish({ status: 'error', errorMessage: 'provider_missing' });
            reportDiagnostic?.({
              code: 'provider_failed', sourceId: snapshot.source.id,
              message: providerFailure instanceof Error ? providerFailure.message : 'Data provider request failed',
            });
            return providerError(snapshot.source.id);
          }
          try {
            const loaded = await loadSurfaceSource({
              source: snapshot.source, resourcePolicy: snapshot.resourcePolicy, provider,
              ...(reportDiagnostic === undefined ? {} : { reportDiagnostic }),
              async authorize(resource, action) {
                if (!isRequestCurrent()) return { can: false };
                // 授权检查与缓存身份必须使用同一个所属上下文，不能回退到无关全局授权。
                const meta = adminContext.getProviderMeta(resource);
                const decision = accessControl
                  ? await accessControl.can({ resource, action, ...(meta === undefined ? {} : { meta }) })
                  : { can: true };
                return isRequestCurrent() ? decision : { can: false };
              },
            });
            querySpan.finish({
              status: loaded.status === 'error' ? 'error' : 'ok',
              ...(loaded.status === 'error' ? { errorMessage: loaded.error.code } : {}),
            });
            return loaded;
          } catch (failure) {
            querySpan.finish({
              status: 'error',
              errorMessage: failure instanceof Error ? failure.message : 'provider_failed',
            });
            reportDiagnostic?.({
              code: 'provider_failed', sourceId: snapshot.source.id,
              message: failure instanceof Error ? failure.message : 'Data provider request failed',
            });
            return providerError(snapshot.source.id);
          }
        },
      };
    });
  });

  export async function refresh(sourceId?: string): Promise<void> {
    if (!validation.ok) { sourceCache.clear(); return; }
    await untrack(() => sourceCache.reconcile(sourceRequests, sourceId ?? true));
  }

  $effect.pre(() => {
    const validatedSpec = validation;
    const requests = sourceRequests;
    const scope = sessionIdentity;
    untrack(() => {
      if (!sameSourceIdentity(previousScope, scope)) {
        previousScope = [...scope];
        widgetScopeRevision += 1;
      }
      if (!validatedSpec.ok) {
        sourceCache.clear();
        onError?.({ type: 'validation', issues: validatedSpec.issues });
        return;
      }
      void sourceCache.reconcile(requests);
    });
  });
  let liveAnnouncement = $state('');
  const liveAnnouncer = createThrottledSurfaceAriaLiveAnnouncer({ onAnnounce: (msg) => { liveAnnouncement = msg; } });
  $effect(() => {
    if (!validation.ok) return;
    const streaming = pendingWidgets.length > 0 || partialWidget !== null;
    const doneCount = renderSlots.filter((s) => s.kind === 'widget').length;
    const surfaceTitle = validation.value.title;
    const errCount = droppedWidgets.length;
    untrack(() => { liveAnnouncer.notifyProgress({ title: surfaceTitle, completedWidgetCount: doneCount, isStreaming: streaming, errorCount: errCount }); });
  });
  const SURFACE_GAP_CLASSES: Readonly<Record<'sm' | 'md' | 'lg', string>> = {
    sm: 'surface-gap-sm gap-2',
    md: 'surface-gap-md gap-4',
    lg: 'surface-gap-lg gap-6',
  };

  const SURFACE_SPAN_CLASSES: Readonly<Record<number, string>> = {
    1: 'surface-span-1 col-span-full @min-[38rem]/svadmin-surface:col-span-1',
    2: 'surface-span-2 col-span-full @min-[38rem]/svadmin-surface:col-span-2',
    3: 'surface-span-3 col-span-full @min-[38rem]/svadmin-surface:col-span-3',
    4: 'surface-span-4 col-span-full @min-[38rem]/svadmin-surface:col-span-4',
    5: 'surface-span-5 col-span-full @min-[38rem]/svadmin-surface:col-span-5',
    6: 'surface-span-6 col-span-full @min-[38rem]/svadmin-surface:col-span-6',
    7: 'surface-span-7 col-span-full @min-[38rem]/svadmin-surface:col-span-7',
    8: 'surface-span-8 col-span-full @min-[38rem]/svadmin-surface:col-span-8',
    9: 'surface-span-9 col-span-full @min-[38rem]/svadmin-surface:col-span-9',
    10: 'surface-span-10 col-span-full @min-[38rem]/svadmin-surface:col-span-10',
    11: 'surface-span-11 col-span-full @min-[38rem]/svadmin-surface:col-span-11',
    12: 'surface-span-12 col-span-full @min-[38rem]/svadmin-surface:col-span-12',
  };

  function resolveSurfaceGapClass(gap: 'sm' | 'md' | 'lg' | undefined): string {
    return SURFACE_GAP_CLASSES[gap ?? 'md'];
  }

  function resolveSurfaceSpanClass(span: number | undefined, fallback = 12): string {
    const target = span ?? fallback;
    return SURFACE_SPAN_CLASSES[target] ?? SURFACE_SPAN_CLASSES[fallback] ?? 'surface-span-12 col-span-full @min-[38rem]/svadmin-surface:col-span-12';
  }

  onDestroy(() => { destroyed = true; sourceCache.dispose(); liveAnnouncer.dispose(); });
</script>

{#if validation.ok}
  {@const validSurface = validation.value}
  {#snippet renderWidgetNode(widget: SurfaceWidget, depth: number)}
    {#if depth <= SURFACE_LIMITS.maxContainerDepth && isSurfaceWidgetVisible(widget, paramBindings, effectiveParamValues)}
      {@const registration = widgetRegistrations.get(widget.type)}
      {@const WidgetComponent = registration?.component}
      {@const semantic = registration?.presentation === 'surface-appearance/v1'}
      {#snippet childWidgetsSlot(childIds: readonly string[])}
        <div class="surface-grid grid grid-cols-12 {resolveSurfaceGapClass(validSurface.layout.gap)}">
          {#each childIds as childId (childId)}
            {@const childWidget = widgetsById.get(childId)}
            {#if childWidget}
              {@render renderWidgetNode(childWidget, depth + 1)}
            {/if}
          {/each}
        </div>
      {/snippet}
      {@const isInspected = inspectMode && selectedWidgetId === widget.id}
      <div
        class="surface-widget relative min-w-0 {resolveSurfaceSpanClass(widget.placement?.columnSpan, 12)} {semantic ? appearanceClasses(widget.props) : ''} {inspectMode ? 'surface-widget--inspectable rounded-lg outline-1 outline-dashed outline-primary outline-offset-2' : ''} {isInspected ? 'surface-widget--inspected outline-2 outline-solid outline-primary ring-4 ring-primary/20' : ''}"
        data-testid="surface-widget-{widget.id}"
        data-surface-span={widget.placement?.columnSpan ?? 12}
        data-surface-inspectable={inspectMode ? 'true' : undefined}
        data-surface-inspected={isInspected ? 'true' : undefined}
      >
        {#if inspectMode}
          <button
            type="button"
            class="surface-inspect-chip absolute top-1.5 right-1.5 z-20 cursor-pointer rounded-full border border-primary bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-primary"
            data-testid="surface-inspect-btn-{widget.id}"
            onclick={(ev) => {
              ev.stopPropagation();
              onInspectWidget?.({ widgetId: widget.id, widgetType: widget.type, mentionToken: formatWidgetMentionToken(widget.id), widget });
            }}
          >@widget:{widget.id}</button>
        {/if}
        {#if WidgetComponent}
          {@const sanitizedProps = sanitizeWidgetPropsForStreaming(semantic ? withoutSurfaceAppearance(widget.props) : widget.props, pendingWidgets.length > 0 || partialWidget !== null).props}
          <SurfaceWidgetBoundary widgetId={widget.id} widgetType={widget.type} astHash={computeSurfaceWidgetAstHash(widget.type, sanitizedProps, widget.binding)} isStreaming={pendingWidgets.length > 0 || partialWidget !== null}>
            <WidgetComponent widgetId={widget.id} widgetType={widget.type} props={sanitizedProps}
              data={presentSurfaceData(resolveSurfaceSourceData(widget, widget.binding ? sourceStates.get(widget.binding.sourceId) : undefined))}
              locale={activeLocale} messages={activeMessages}
              {...(registration?.getChildWidgetIds ? { renderChildWidgets: childWidgetsSlot } : {})}
              {...(initialFormValues ? { initialFormValues } : {})}
              {...(onFormValuesChange ? { onFormValuesChange } : {})}
              {...(onInteraction === undefined && !widgetHasParamAction(widget.id, 'select-record') ? {} : {
                onSelectRecord: (record: JsonObject) => recordSelected(validSurface.surfaceId, widget.id, widget.binding?.sourceId, record),
              })}
              {...(onInteraction === undefined && !widgetHasParamAction(widget.id, 'submit-values') && !widgetHasMutationBinding(widget.id) ? {} : {
                onSubmitValues: (values: JsonObject) => valuesSubmitted(validSurface.surfaceId, widget.id, widget.binding?.sourceId, values),
              })} />
          </SurfaceWidgetBoundary>
        {/if}
      </div>
    {/if}
  {/snippet}
  <section class="surface @container/svadmin-surface w-full min-w-0 {className}" aria-labelledby="surface-{validSurface.surfaceId}-title" data-surface-id={validSurface.surfaceId}>
    <div class="surface-sr-only sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="surface-aria-live">{liveAnnouncement}</div>
    <header class="surface-header mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 id="surface-{validSurface.surfaceId}-title" class="m-0 text-[clamp(1.25rem,2vw,1.75rem)] leading-[1.2] text-foreground">{validSurface.title}</h2>
      {#if paramBindings && paramBindings.params.length > 0}
        <div class="surface-params flex flex-wrap items-center gap-2" role="toolbar" aria-label="Surface filters" data-testid="surface-params-toolbar">
          {#each paramBindings.params as param (param.name)}
            {@const currentVal = effectiveParamValues[param.name]}
            <label class="surface-param-field inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span class="surface-param-label font-medium">{param.label ?? param.name}</span>
              {#if param.kind === 'enum' && param.options}
                <select
                  class="surface-param-control h-[1.875rem] rounded-[4px] border border-border bg-card px-2 text-xs text-foreground"
                  data-surface-param={param.name}
                  value={currentVal === null || currentVal === undefined ? '' : String(currentVal)}
                  onchange={(e) => {
                    const raw = (e.currentTarget as HTMLSelectElement).value;
                    const matched = param.options?.find((opt) => String(opt ?? '') === raw) ?? null;
                    updateLocalParam(param, matched);
                  }}
                >
                  {#each param.options as opt, oIdx (`${param.name}:${oIdx}`)}
                    <option value={opt === null ? '' : String(opt)}>{opt === null || opt === '' ? 'All' : String(opt)}</option>
                  {/each}
                </select>
              {:else if param.kind === 'boolean'}
                <input
                  type="checkbox"
                  data-surface-param={param.name}
                  checked={currentVal === true}
                  onchange={(e) => updateLocalParam(param, (e.currentTarget as HTMLInputElement).checked)}
                />
              {:else if param.kind === 'number'}
                <input
                  type="number"
                  class="surface-param-control h-[1.875rem] rounded-[4px] border border-border bg-card px-2 text-xs text-foreground"
                  data-surface-param={param.name}
                  min={param.min}
                  max={param.max}
                  value={typeof currentVal === 'number' ? String(currentVal) : ''}
                  oninput={(e) => {
                    const raw = (e.currentTarget as HTMLInputElement).value.trim();
                    updateLocalParam(param, raw === '' ? null : Number(raw));
                  }}
                />
              {:else}
                <input
                  type="search"
                  class="surface-param-control h-[1.875rem] rounded-[4px] border border-border bg-card px-2 text-xs text-foreground"
                  data-surface-param={param.name}
                  value={typeof currentVal === 'string' ? currentVal : ''}
                  oninput={(e) => updateLocalParam(param, (e.currentTarget as HTMLInputElement).value)}
                />
              {/if}
            </label>
          {/each}
        </div>
      {/if}
    </header>
    <div class="surface-grid grid grid-cols-12 {resolveSurfaceGapClass(validSurface.layout.gap)}">
      {#key widgetScopeRevision}
        {#each renderSlots as slot (slot.key)}
          {#if slot.kind === 'widget'}
            {@render renderWidgetNode(slot.widget, 0)}
          {:else if slot.kind === 'pending'}
            {#if partialWidget && (slot.pending.id === partialWidget.ref || slot.pending.id === partialWidget.widgetId)}
              <SurfacePartialWidget pw={partialWidget} span={slot.pending.columnSpan ?? 12} {activeMessages} {pendingPropSlots} />
            {:else}
              <div
                class="surface-widget {resolveSurfaceSpanClass(slot.pending.columnSpan, 6)} surface-pending-slot relative flex min-h-[5.5rem] min-w-0 flex-col gap-2 rounded-lg border border-dashed border-border bg-card px-5 py-4"
                role="status"
                aria-busy="true"
                aria-label="{activeMessages.widgetPending} ({slot.pending.id})"
                data-testid="surface-pending-{slot.pending.id}"
              >
                <div class="surface-pending-bar surface-pending-bar-title h-3.5 w-[38%] rounded-[4px] bg-muted"></div>
                <div class="surface-pending-bar surface-pending-bar-body h-6 w-[76%] rounded-[4px] bg-muted"></div>
                <span class="surface-pending-caption text-xs leading-tight text-muted-foreground">{activeMessages.widgetPending}</span>
              </div>
            {/if}
          {:else}
            <div
              class="surface-widget {resolveSurfaceSpanClass(6, 6)} surface-dropped-slot relative flex min-h-[5.5rem] min-w-0 flex-col gap-2 rounded-lg border border-dashed border-destructive bg-card px-5 py-4"
              role="status"
              data-testid="surface-dropped-{slot.dropped.widgetId ?? slot.dropped.ref}"
            >
              <strong class="surface-dropped-title text-[13px] text-foreground">{slot.dropped.widgetId ?? slot.dropped.ref}</strong>
              <span class="surface-dropped-caption text-xs text-muted-foreground"><code>{slot.dropped.code}</code>: {slot.dropped.message}</span>
            </div>
          {/if}
        {/each}
        {#if partialWidget && !renderSlots.some((s) => s.kind === 'pending' && (s.pending.id === partialWidget.ref || s.pending.id === partialWidget.widgetId))}
          <SurfacePartialWidget pw={partialWidget} span={12} {activeMessages} {pendingPropSlots} />
        {/if}
      {/key}
    </div>
  </section>
{:else if partialWidget && (spec === null || spec === undefined)}
  <section class="surface @container/svadmin-surface w-full min-w-0 {className}" data-surface-streaming-preview>
    <div class="surface-grid surface-gap-md grid grid-cols-12 gap-4">
      <SurfacePartialWidget pw={partialWidget} span={12} {activeMessages} {pendingPropSlots} />
    </div>
  </section>
{:else}
  <section class="surface-error w-full min-w-0 rounded-xl border border-destructive bg-card p-4 text-destructive {className}" role="alert" data-surface-error>
    <h2 class="m-0 text-[clamp(1.25rem,2vw,1.75rem)] leading-[1.2] text-foreground">{activeMessages.renderErrorTitle}</h2>
    <ul class="mt-3 mb-0 list-disc ps-5">{#each validation.issues as issue, issueIndex (`${issue.code}:${issue.path}:${issueIndex}`)}
      <li><code>{issue.code}</code>: {issue.message}</li>
    {/each}</ul>
  </section>
{/if}
