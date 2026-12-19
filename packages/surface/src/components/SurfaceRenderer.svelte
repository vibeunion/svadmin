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
    coerceSurfaceParamValue,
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
  import type {
    SurfaceDataError, SurfaceDataProvider, SurfacePolicy, SurfaceWidget,
    SurfaceSourceDataState, SurfaceValidationIssue, SurfaceWidgetDataState, JsonObject, JsonPrimitive,
  } from '../types.js';
  import { validateSurfaceSpec } from '../validation.js';
  import { createSurfaceSourceCache, sameSourceIdentity, snapshotSurfaceSource } from '../source-cache.js';
  import type { SurfaceSourceRequest } from '../source-cache.js';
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
  }

  type RenderSlot =
    | { readonly kind: 'widget'; readonly key: string; readonly widget: SurfaceWidget }
    | { readonly kind: 'pending'; readonly key: string; readonly pending: SurfacePendingWidget }
    | { readonly kind: 'dropped'; readonly key: string; readonly dropped: SurfaceDroppedWidget };

  let {
    spec, policy, catalog = defaultSurfaceCatalog, dataProvider,
    pendingWidgets = [], droppedWidgets = [], paramBindings, paramValues, onParamChange,
    scopeKey = '', dataScopeKey,
    locale, messages, class: className = '', onError, onInteraction,
  }: SurfaceRendererProps = $props();

  const adminContext = captureAdminContext();
  const i18n = useTranslation();
  const activeLocale = $derived(locale ?? i18n.locale);
  const activeMessages = $derived(resolveSurfaceMessages(activeLocale, messages));
  let internalParams = $state<Record<string, JsonPrimitive>>({});
  const effectiveParamValues = $derived.by<SurfaceParamValues>(() => {
    if (!paramBindings) return {};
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

  const renderSlots: readonly RenderSlot[] = $derived.by(() => {
    if (!validation.ok) return [];
    const resolved = validation.value.widgets;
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

  function applyInteractionToParams(event: SurfaceInteractionEvent): void {
    if (!paramBindings) return;
    const patch = resolveSurfaceInteractionParamPatch(paramBindings, event);
    if (!patch) return;
    const next = { ...effectiveParamValues, ...patch };
    if (paramValues === undefined) {
      internalParams = next;
    }
    onParamChange?.(next);
  }

  function widgetHasParamAction(widgetId: string, eventKind: 'select-record' | 'submit-values'): boolean {
    return Boolean(paramBindings?.actions?.some((a) => a.widgetId === widgetId && a.event === eventKind));
  }

  function recordSelected(surfaceId: string, widgetId: string, sourceId: string | undefined, record: JsonObject): void {
    const event: SurfaceInteractionEvent = {
      type: 'select-record', surfaceId, widgetId, record,
      ...(sourceId === undefined ? {} : { sourceId }),
    };
    applyInteractionToParams(event);
    onInteraction?.(event);
  }

  function valuesSubmitted(surfaceId: string, widgetId: string, sourceId: string | undefined, values: JsonObject): void {
    // 组件值同样属于不可信输入：重新校验并深拷贝后才交给参数总线或宿主。
    const projected = projectInteractionValues(values);
    if (projected === null) return;
    const event: SurfaceInteractionEvent = {
      type: 'submit-values', surfaceId, widgetId, values: projected,
      ...(sourceId === undefined ? {} : { sourceId }),
    };
    applyInteractionToParams(event);
    onInteraction?.(event);
  }
  const widgetRegistrations = $derived(new Map(catalog.widgets.map((widget) => [widget.type, widget])));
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
  });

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
          if (!provider) {
            reportDiagnostic?.({
              code: 'provider_failed', sourceId: snapshot.source.id,
              message: providerFailure instanceof Error ? providerFailure.message : 'Data provider request failed',
            });
            return providerError(snapshot.source.id);
          }
          try {
            return await loadSurfaceSource({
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
          } catch (failure) {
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
  onDestroy(() => { destroyed = true; sourceCache.dispose(); });
</script>

{#if validation.ok}
  <section class="surface {className}" aria-labelledby="surface-{validation.value.surfaceId}-title" data-surface-id={validation.value.surfaceId}>
    <header class="surface-header">
      <h2 id="surface-{validation.value.surfaceId}-title">{validation.value.title}</h2>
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
    <div class="surface-grid surface-gap-{validation.value.layout.gap ?? 'md'}">
      {#key widgetScopeRevision}
        {#each renderSlots as slot (slot.key)}
          {#if slot.kind === 'widget'}
            {@const widget = slot.widget}
            {@const registration = widgetRegistrations.get(widget.type)}
            {@const WidgetComponent = registration?.component}
            {@const semantic = registration?.presentation === 'surface-appearance/v1'}
            <div class="surface-widget surface-span-{widget.placement?.columnSpan ?? 12} {semantic ? appearanceClasses(widget.props) : ''}" data-testid="surface-widget-{widget.id}">
              {#if WidgetComponent}
                <WidgetComponent widgetId={widget.id} props={semantic ? withoutSurfaceAppearance(widget.props) : widget.props}
                  data={presentSurfaceData(resolveSurfaceSourceData(widget, widget.binding ? sourceStates.get(widget.binding.sourceId) : undefined))}
                  locale={activeLocale} messages={activeMessages}
                  {...(onInteraction === undefined && !widgetHasParamAction(widget.id, 'select-record') ? {} : {
                    onSelectRecord: (record: JsonObject) => recordSelected(validation.value.surfaceId, widget.id, widget.binding?.sourceId, record),
                  })}
                  {...(onInteraction === undefined && !widgetHasParamAction(widget.id, 'submit-values') ? {} : {
                    onSubmitValues: (values: JsonObject) => valuesSubmitted(validation.value.surfaceId, widget.id, widget.binding?.sourceId, values),
                  })} />
              {/if}
            </div>
          {:else if slot.kind === 'pending'}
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
      {/key}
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

<style>
  .surface, .surface-error { width: 100%; min-width: 0; }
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
  .surface-widget { grid-column: 1 / -1; min-width: 0; }
  .surface-appearance { border-block: 1px solid var(--border); border-inline-end: 1px solid var(--border); border-inline-start-style: solid; border-radius: 0.75rem; background: var(--card); }
  .surface-pending-slot, .surface-dropped-slot { display: flex; flex-direction: column; gap: 0.5rem; min-height: 5.5rem; padding: 1rem 1.25rem; border: 1px dashed var(--border); border-radius: 0.5rem; background: var(--card); }
  .surface-dropped-slot { border-color: var(--destructive); }
  .surface-dropped-title { font-size: 0.8125rem; color: var(--foreground); }
  .surface-dropped-caption { font-size: 0.75rem; color: var(--muted-foreground); }
  .surface-pending-bar { border-radius: 0.25rem; background: var(--muted, rgba(127, 127, 127, 0.14)); }
  .surface-pending-bar-title { width: 38%; height: 0.875rem; }
  .surface-pending-bar-body { width: 76%; height: 1.5rem; }
  .surface-pending-caption { color: var(--muted-foreground); font-size: 0.75rem; line-height: 1.25; }
  .surface-error { padding: 1rem; border: 1px solid var(--destructive); border-radius: 0.75rem; background: var(--card); color: var(--destructive); }
  .surface-error ul { margin: 0.75rem 0 0; padding-left: 1.25rem; }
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
</style>
