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
    type SurfaceSourceDataState, type SurfaceValidationIssue, type SurfaceWidgetDataState, type JsonObject, type JsonPrimitive,
  } from '../types.js';
  import { validateSurfaceSpec } from '../validation.js';
  import { createSurfaceSourceCache, sameSourceIdentity, snapshotSurfaceSource } from '../source-cache.js';
  import type { SurfaceSourceRequest } from '../source-cache.js';
  import SurfaceWidgetBoundary from './SurfaceWidgetBoundary.svelte';
  import { computeSurfaceWidgetAstHash, createThrottledSurfaceAriaLiveAnnouncer } from '../openui-streaming-a11y.js';
  import { surfaceMetric } from '../recipes.js';
  import '../styles.css';
  import { withoutSurfaceAppearance } from '../workflows/catalog.js';

  function appearanceClasses(props: JsonObject): string {
    const appearance = props['appearance'] as { tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info' } | undefined;
    if (!appearance) return '';
    const classes = surfaceMetric({ tone: appearance.tone });
    return `surface-appearance ${classes.root} ${classes.card}`;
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
        <div class="surface-grid surface-gap-{validSurface.layout.gap ?? 'md'}">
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
        class="surface-widget surface-span-{widget.placement?.columnSpan ?? 12} {semantic ? appearanceClasses(widget.props) : ''} {inspectMode ? 'surface-widget--inspectable' : ''} {isInspected ? 'surface-widget--inspected' : ''}"
        data-testid="surface-widget-{widget.id}"
        data-surface-span={widget.placement?.columnSpan ?? 12}
        data-surface-inspectable={inspectMode ? 'true' : undefined}
        data-surface-inspected={isInspected ? 'true' : undefined}
      >
        {#if inspectMode}
          <button
            type="button"
            class="surface-inspect-chip"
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
  <section class="surface {className}" aria-labelledby="surface-{validSurface.surfaceId}-title" data-surface-id={validSurface.surfaceId}>
    <div class="surface-sr-only" role="status" aria-live="polite" aria-atomic="true" data-testid="surface-aria-live">{liveAnnouncement}</div>
    <header class="surface-header">
      <h2 id="surface-{validSurface.surfaceId}-title">{validSurface.title}</h2>
      {#if paramBindings && paramBindings.params.length > 0}
        <div class="surface-params" role="toolbar" aria-label="Surface filters" data-testid="surface-params-toolbar">
          {#each paramBindings.params as param (param.name)}
            {@const currentVal = effectiveParamValues[param.name]}
            <label class="surface-param-field">
              <span class="surface-param-label">{param.label ?? param.name}</span>
              {#if param.kind === 'enum' && param.options}
                <select
                  class="surface-param-control"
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
                  class="surface-param-control"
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
                  class="surface-param-control"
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
    <div class="surface-grid surface-gap-{validSurface.layout.gap ?? 'md'}">
      {#key widgetScopeRevision}
        {#each renderSlots as slot (slot.key)}
          {#if slot.kind === 'widget'}
            {@render renderWidgetNode(slot.widget, 0)}
          {:else if slot.kind === 'pending'}
            {#if partialWidget && (slot.pending.id === partialWidget.ref || slot.pending.id === partialWidget.widgetId)}
              {@render renderPartialWidget(partialWidget, slot.pending.columnSpan ?? 12)}
            {:else}
              <div
                class="surface-widget surface-span-{slot.pending.columnSpan ?? 6} surface-pending-slot"
                role="status"
                aria-busy="true"
                aria-label="{activeMessages.widgetPending} ({slot.pending.id})"
                data-testid="surface-pending-{slot.pending.id}"
              >
                <div class="surface-pending-bar surface-pending-bar-title"></div>
                <div class="surface-pending-bar surface-pending-bar-body"></div>
                <span class="surface-pending-caption">{activeMessages.widgetPending}</span>
              </div>
            {/if}
          {:else}
            <div
              class="surface-widget surface-span-6 surface-dropped-slot"
              role="status"
              data-testid="surface-dropped-{slot.dropped.widgetId ?? slot.dropped.ref}"
            >
              <strong class="surface-dropped-title">{slot.dropped.widgetId ?? slot.dropped.ref}</strong>
              <span class="surface-dropped-caption"><code>{slot.dropped.code}</code>: {slot.dropped.message}</span>
            </div>
          {/if}
        {/each}
        {#if partialWidget && !renderSlots.some((s) => s.kind === 'pending' && (s.pending.id === partialWidget.ref || s.pending.id === partialWidget.widgetId))}
          {@render renderPartialWidget(partialWidget, 12)}
        {/if}
      {/key}
    </div>
  </section>
{:else if partialWidget && (spec === null || spec === undefined)}
  <section class="surface {className}" data-surface-streaming-preview>
    <div class="surface-grid surface-gap-md">
      {@render renderPartialWidget(partialWidget, 12)}
    </div>
  </section>
{:else}
  <section class="surface-error {className}" role="alert" data-surface-error>
    <h2>{activeMessages.renderErrorTitle}</h2>
    <ul>{#each validation.issues as issue, issueIndex (`${issue.code}:${issue.path}:${issueIndex}`)}
      <li><code>{issue.code}</code>: {issue.message}</li>
    {/each}</ul>
  </section>
{/if}

{#snippet renderPartialWidget(pw: PartialStreamingWidgetSnapshot, span: number)}
  <div
    class="surface-widget surface-span-{span} surface-partial-slot"
    role="status"
    aria-busy="true"
    data-testid="surface-partial-widget-{pw.widgetId}"
  >
    <div class="surface-partial-head">
      <strong class="surface-partial-title">{pw.title}</strong>
      <span class="surface-partial-badge">{activeMessages.widgetPending}</span>
    </div>
    {#if pendingPropSlots && (pendingPropSlots.lhs === pw.ref || pendingPropSlots.widgetId === pw.widgetId)}
      <div class="surface-partial-prop-slots" data-testid="surface-pending-prop-slots">
        {#each pendingPropSlots.filledProps as filledKey (`filled:${filledKey}`)}
          <span class="surface-partial-prop-pill is-filled" data-prop-ready={filledKey}>{filledKey}</span>
        {/each}
        {#each pendingPropSlots.pendingProps as pendKey (`pend:${pendKey}`)}
          <span class="surface-partial-prop-pill is-pending surface-partial-shimmer" data-prop-pending={pendKey}>{pendKey}</span>
        {/each}
      </div>
    {/if}
    {#if pw.widgetType === 'resource-table'}
      <div class="surface-partial-table">
        {#each pw.items as col, cIdx (`col:${cIdx}`)}
          <div class="surface-partial-col" data-testid="surface-partial-col">
            <span class="surface-partial-col-label">{String(col['label'] ?? col['field'] ?? '')}</span>
            <div class="surface-pending-bar surface-partial-shimmer"></div>
          </div>
        {/each}
        <div class="surface-partial-col surface-partial-col-pending" data-testid="surface-partial-trailing-shimmer">
          <div class="surface-pending-bar surface-partial-shimmer"></div>
          <div class="surface-pending-bar surface-partial-shimmer"></div>
        </div>
      </div>
    {:else}
      <div class="surface-partial-form">
        {#each pw.items as fld, fIdx (`fld:${fIdx}`)}
          <div class="surface-partial-field" data-testid="surface-partial-field">
            <span class="surface-partial-col-label">{String(fld['label'] ?? fld['name'] ?? '')}</span>
            <div class="surface-partial-input-box"></div>
          </div>
        {/each}
        <div class="surface-partial-field" data-testid="surface-partial-trailing-shimmer">
          <div class="surface-pending-bar surface-partial-shimmer"></div>
          <div class="surface-pending-bar surface-partial-shimmer surface-partial-input-shimmer"></div>
        </div>
      </div>
    {/if}
  </div>
{/snippet}

<style>
  .surface-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
  .surface, .surface-error { width: 100%; min-width: 0; }
  .surface { container-type: inline-size; container-name: svadmin-surface; }
  .surface-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 1rem; }
  .surface-header h2, .surface-error h2 { margin: 0; color: var(--foreground); font-size: clamp(1.25rem, 2vw, 1.75rem); line-height: 1.2; }
  .surface-params { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .surface-param-field { display: inline-flex; align-items: center; gap: 0.375rem; font-size: 0.75rem; color: var(--muted-foreground); }
  .surface-param-label { font-weight: 500; }
  .surface-param-control { height: 1.875rem; padding: 0 0.5rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); color: var(--foreground); font-size: 0.75rem; }
  .surface-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); }
  .surface-gap-sm { gap: 0.5rem; }
  .surface-gap-md { gap: 1rem; }
  .surface-gap-lg { gap: 1.5rem; }
  .surface-widget { grid-column: 1 / -1; min-width: 0; position: relative; }
  .surface-widget--inspectable { outline: 1px dashed var(--primary); outline-offset: 2px; border-radius: 0.5rem; }
  .surface-widget--inspected { outline: 2px solid var(--primary); box-shadow: 0 0 0 4px color-mix(in oklch, var(--primary) 18%, transparent); }
  .surface-inspect-chip { position: absolute; top: 0.375rem; right: 0.375rem; z-index: 20; border: 1px solid var(--primary); border-radius: 999px; background: var(--card); color: var(--primary); padding: 0.125rem 0.5rem; font-family: ui-monospace, monospace; font-size: 0.6875rem; font-weight: 600; cursor: pointer; }
  .surface-appearance { border-block: 1px solid var(--border); border-inline-end: 1px solid var(--border); border-inline-start-style: solid; border-radius: 0.75rem; background: var(--card); }
  .surface-pending-slot, .surface-dropped-slot { display: flex; flex-direction: column; gap: 0.5rem; min-height: 5.5rem; padding: 1rem 1.25rem; border: 1px dashed var(--border); border-radius: 0.5rem; background: var(--card); }
  .surface-dropped-slot { border-color: var(--destructive); }
  .surface-dropped-title { font-size: 0.8125rem; color: var(--foreground); }
  .surface-dropped-caption { font-size: 0.75rem; color: var(--muted-foreground); }
  .surface-pending-bar { border-radius: 0.25rem; background: var(--muted, rgba(127, 127, 127, 0.14)); }
  .surface-pending-bar-title { width: 38%; height: 0.875rem; }
  .surface-pending-bar-body { width: 76%; height: 1.5rem; }
  .surface-pending-caption { color: var(--muted-foreground); font-size: 0.75rem; line-height: 1.25; }
  .surface-partial-slot { display: flex; flex-direction: column; gap: 0.75rem; padding: 1rem 1.25rem; border: 1px dashed var(--border); border-radius: 0.625rem; background: var(--card); }
  .surface-partial-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .surface-partial-title { font-size: 0.875rem; color: var(--foreground); }
  .surface-partial-badge { font-size: 0.6875rem; padding: 0.125rem 0.5rem; border-radius: 999px; background: var(--muted); color: var(--muted-foreground); }
  .surface-partial-prop-slots { display: flex; flex-wrap: wrap; gap: 0.375rem; }
  .surface-partial-prop-pill { padding: 0.125rem 0.5rem; border-radius: 999px; border: 1px solid var(--border); font-family: ui-monospace, monospace; font-size: 0.6875rem; }
  .surface-partial-prop-pill.is-filled { border-color: var(--primary); color: var(--primary); }
  .surface-partial-prop-pill.is-pending { border-style: dashed; color: var(--muted-foreground); }
  .surface-partial-table, .surface-partial-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr)); gap: 0.625rem; }
  .surface-partial-col, .surface-partial-field { display: flex; flex-direction: column; gap: 0.375rem; padding: 0.5rem; border: 1px solid var(--border); border-radius: 0.375rem; }
  .surface-partial-col-pending { border-style: dashed; }
  .surface-partial-col-label { font-size: 0.75rem; font-weight: 500; color: var(--foreground); }
  .surface-partial-input-box { height: 1.75rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background); }
  .surface-partial-shimmer { height: 0.75rem; width: 82%; animation: surface-shimmer-pulse 1.4s ease-in-out infinite; }
  .surface-partial-input-shimmer { height: 1.75rem; width: 100%; }
  @keyframes surface-shimmer-pulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 0.95; } }
  .surface-error { padding: 1rem; border: 1px solid var(--destructive); border-radius: 0.75rem; background: var(--card); color: var(--destructive); }
  .surface-error ul { margin: 0.75rem 0 0; padding-left: 1.25rem; }
  @container svadmin-surface (min-width: 38rem) {
    .surface-span-1 { grid-column: span 1; }
    .surface-span-2 { grid-column: span 2; }
    .surface-span-3 { grid-column: span 3; }
    .surface-span-4 { grid-column: span 4; }
    .surface-span-5 { grid-column: span 5; }
    .surface-span-6 { grid-column: span 6; }
    .surface-span-7 { grid-column: span 7; }
    .surface-span-8 { grid-column: span 8; }
    .surface-span-9 { grid-column: span 9; }
    .surface-span-10 { grid-column: span 10; }
    .surface-span-11 { grid-column: span 11; }
    .surface-span-12 { grid-column: span 12; }
  }
  @supports not (container-type: inline-size) {
    @media (min-width: 48rem) {
      .surface-span-1 { grid-column: span 1; }
      .surface-span-2 { grid-column: span 2; }
      .surface-span-3 { grid-column: span 3; }
      .surface-span-4 { grid-column: span 4; }
      .surface-span-5 { grid-column: span 5; }
      .surface-span-6 { grid-column: span 6; }
      .surface-span-7 { grid-column: span 7; }
      .surface-span-8 { grid-column: span 8; }
      .surface-span-9 { grid-column: span 9; }
      .surface-span-10 { grid-column: span 10; }
      .surface-span-11 { grid-column: span 11; }
      .surface-span-12 { grid-column: span 12; }
    }
  }
</style>
