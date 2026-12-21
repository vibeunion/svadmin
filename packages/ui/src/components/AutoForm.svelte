<script lang="ts">
  import { bindResourceRendering, type ResourceRendering } from '../rendering/index.js';
  import { definedReactiveOptions, definedOptions } from '@svadmin/core/options';
  import { captureAdminContext, captureAuthSession, useResourceContract, getContractFormFields, deriveValidator, useNavigation, useCan, useForm, parseQueryKey } from '@svadmin/core';
  import { resolveDeclaredFieldLayout } from '@svadmin/core/schema-form';
  import { useQueryClient } from '@tanstack/svelte-query';
  import { slide } from 'svelte/transition';
  import { untrack } from 'svelte';
  import type { AutoSaveOptions, FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';

  import { Button } from './ui/button/index.js';
  import TooltipButton from './TooltipButton.svelte';
  import * as Card from './ui/card/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Save, ArrowLeft, Loader2, AlertCircle } from '@lucide/svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import {
    buildFormGroups,
    buildSpanByKey,
    gridClassFor,
    isFullWidthField,
    spanClass,
    type FormLayoutGroup,
  } from './auto-form-layout.js';
  import type { UploadCancelHandler, UploadHandler } from './file-upload-types.js';
  import * as Alert from './ui/alert/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import ErrorSummary from './ErrorSummary.svelte';
  import FormDirtyDiffModal from './FormDirtyDiffModal.svelte';
  import { activateFieldAncestorContainers, computeFormDirtyDiff, resolveConfirmDirtyDiffOptions, type ConfirmDirtyDiffProp } from './form-governance.js';
  import AutoSaveIndicator from './AutoSaveIndicator.svelte';
  import AutoFormReadonlyView from './AutoFormReadonlyView.svelte';
  import AutoFormGroupCard from './AutoFormGroupCard.svelte';
  import { useComponentConfig } from './component-config.js';
  import {
    applyConvertValues,
    applyTransformValues,
    buildFieldLabelMap,
    collectAllowlistedDraftSnapshot,
    focusFirstActionableControl,
    formLayoutStyle,
    parseAllowlistedDraftRestore,
    scrollFieldIntoView,
  } from './auto-form-values.js';
  import { provideFormValuesContext } from './form-values-context.js';
  import {
    applyFormInboundConverters,
    applyFormSubmitTransforms,
    defaultFieldValueForType,
    gridColStyle,
    gridRowStyle,
    omitNilValues,
    readUrlFormValues,
    writeUrlFormValues,
    type ProFieldTransformMap,
    type ProFormColProps,
    type ProFormRowProps,
  } from './auto-form-pro-utils.js';
  import type { ProFormSubmitterConfig } from './pro-form/pro-form-context.svelte.js';
  import { withoutArrayFieldMetadata } from './fields/array-field-metadata.js';
  import { bindAutoFormAgentTools } from './auto-form-agent.svelte.js';
  import { cn } from '../utils.js';
  import type { Snippet } from 'svelte';

  const i18n = useTranslation();

  export interface AutoFormProps {
    resourceName: string;
    rendering?: ResourceRendering | undefined;
    id?: string | number | undefined;
    mode?: 'create' | 'edit' | 'clone' | 'show';
    columns?: 1 | 2 | 3 | 4;
    showHeader?: boolean;
    fieldRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; onchange: (v: unknown) => void }]>;
    /** Custom field renderers mapped by field key (Escape Hatch Level 2) */
    fields?: Record<
      string,
      Snippet<[{
        field: FieldDefinition;
        value: unknown;
        onchange: (v: unknown) => void;
        disabled: boolean;
        invalid: boolean;
      }]>
    >;
    formActions?: Snippet<[{ isLoading: boolean; isDisabled: boolean; onSubmit: () => void }]>;
    headerContent?: Snippet;
    onSuccess?: () => void;
    redirect?: 'list' | false;
    onCancel?: () => void;
    onNavigationGuardReady?: (guard: (fn: () => void) => void) => void;
    /**
     * 可选：当当前表单作用域的真实未保存状态变化时通知宿主。
     * 状态只由 `form.isTainted()` 与上传阻塞派生，不根据 DOM 事件或值比较猜测。
     */
    onDirtyChange?: (dirty: boolean) => void;
    showErrorSummary?: boolean;
    /** 透传给 file 字段的异步上传；成功后字段值只保存 url/uploadId 引用。 */
    upload?: UploadHandler;
    cancelUpload?: UploadCancelHandler;
    /** 宿主显式选择的草稿字段白名单；只包含当前可编辑表单内的字段。 */
    draftFields?: readonly string[];
    /** 仅在宿主显式订阅时输出可分离的字段草稿；不可恢复状态下输出 undefined。 */
    onDraftChange?: (draft: Record<string, unknown> | undefined) => void;
    /** 脏字段停止输入后自动保存；与手动保存共用同一合同校验和写入路径。 */
    autoSave?: AutoSaveOptions;
    layout?: 'vertical' | 'horizontal' | 'inline';
    labelWidth?: number | string;
    labelCol?: number;
    labelAlign?: 'left' | 'right';
    scrollToFirstError?: boolean;
    readonlyMode?: 'disabled' | 'descriptions';
    validate?: (values: Record<string, unknown>) => Record<string, string> | null;
    convertValues?: (values: Record<string, unknown>) => Record<string, unknown>;
    transformValues?: (values: Record<string, unknown>) => Record<string, unknown>;
    collapsibleGroups?: boolean;
    defaultCollapsedGroups?: string[];
    groupExtra?: Snippet<[{ group: FormLayoutGroup; index: number }]>;
    grid?: boolean;
    rowProps?: ProFormRowProps;
    colProps?: ProFormColProps;
    request?: () => Promise<Record<string, unknown>>;
    omitNil?: boolean;
    syncToUrl?: boolean;
    submitter?: ProFormSubmitterConfig | false;
    confirmDirtyDiff?: ConfirmDirtyDiffProp | undefined;
    fieldCodecs?: ProFieldTransformMap | undefined;
    errorDisplay?: 'inline' | 'popover' | undefined;
  }

  let {
    resourceName,
    rendering,
    id,
    mode = 'create',
    columns = 1,
    showHeader = true,
    fieldRenderer,
    fields,
    formActions,
    headerContent,
    onSuccess,
    redirect = 'list',
    onCancel,
    onNavigationGuardReady,
    onDirtyChange,
    showErrorSummary = true,
    upload,
    cancelUpload,
    draftFields,
    onDraftChange,
    autoSave,
    layout: layoutProp,
    labelWidth,
    labelCol,
    labelAlign: labelAlignProp,
    scrollToFirstError: scrollToFirstErrorProp,
    readonlyMode = 'disabled',
    validate: customValidate,
    convertValues: formConvertValues,
    transformValues: formTransformValues,
    collapsibleGroups = false,
    defaultCollapsedGroups = [],
    groupExtra,
    grid = false,
    rowProps,
    colProps,
    request: proRequest,
    omitNil = false,
    syncToUrl = false,
    submitter,
    confirmDirtyDiff,
    fieldCodecs,
    errorDisplay: errorDisplayProp,
  }: AutoFormProps = $props();
  const componentConfig = useComponentConfig();
  const navigation = useNavigation();
  const context = captureAdminContext();
  const binding = useResourceContract(() => resourceName);
  const activeRendering = $derived(bindResourceRendering(rendering, binding.resource));
  const layout = $derived(layoutProp ?? componentConfig.componentDefaults.Form?.layout ?? 'vertical');
  const labelAlign = $derived(labelAlignProp ?? componentConfig.componentDefaults.Form?.labelAlign ?? 'left');
  const scrollToFirstError = $derived(scrollToFirstErrorProp ?? componentConfig.componentDefaults.Form?.scrollToFirstError ?? true);
  const errorDisplay = $derived(errorDisplayProp ?? componentConfig.componentDefaults.Form?.errorDisplay ?? 'inline');
  const isReadonly = $derived(mode === 'show');
  const instanceId = $props.id();

  // ─── Resource metadata ────────────────────────────────────────────
  const resource = $derived(context.getResource(resourceName));
  const primaryKey = $derived(resource.primaryKey ?? 'id');
  const contractFields = $derived(getContractFormFields(binding.resource, mode));
  const readPermission = useCan(() => definedOptions({
    resource: resourceName, action: mode === 'edit' ? 'edit' : 'show', id,
    queryOptions: { enabled: mode !== 'create' },
  }));
  const createPermission = useCan(() => ({
    resource: resourceName, action: 'create', queryOptions: { enabled: mode === 'create' || mode === 'clone' },
  }));
  const permissionPending = $derived(mode === 'create' ? createPermission.isLoading
    : readPermission.isLoading || (mode === 'clone' && createPermission.isLoading));
  const permissionError = $derived(mode === 'create' ? createPermission.isError
    : readPermission.isError || (mode === 'clone' && createPermission.isError));
  const allowed = $derived(mode === 'create' ? resource.canCreate !== false && createPermission.allowed
    : mode === 'edit' ? resource.canEdit !== false && readPermission.allowed
    : mode === 'show' ? resource.canShow !== false && readPermission.allowed
    : resource.canCreate !== false && resource.canShow !== false && readPermission.allowed && createPermission.allowed);

  const formFields = $derived(resource.fields.filter(f => {
    if (f.key === primaryKey) return false;
    if (!contractFields.includes(f.key)) return false;
    if (f.showInForm === false) return false;
    if ((mode === 'create' || mode === 'clone') && f.showInCreate === false) return false;
    if (mode === 'edit' && f.showInEdit === false) return false;
    if (mode === 'show' && f.showInShow === false) return false;
    return true;
  }));

  const declarativeLayout = $derived(resolveDeclaredFieldLayout(formFields));
  const spanByKey = $derived(buildSpanByKey(declarativeLayout));
  const effectiveColumns = $derived(declarativeLayout?.kind === 'flat' ? declarativeLayout.columns : columns);

  const groups = $derived.by((): FormLayoutGroup[] => buildFormGroups({
    layout: declarativeLayout,
    fields: formFields,
    columns,
  }));
  const hasGroups = $derived(groups.length > 0);
  const gridClass = $derived(gridClassFor(effectiveColumns));

  const defaults = $derived((() => {
    const d: Record<string, unknown> = {};
    for (const f of formFields) d[f.key] = f.defaultValue ?? defaultFieldValueForType(f);
    return d;
  })());

  const validator = $derived.by(() => {
    const fieldValidator = deriveValidator(formFields, { translate: i18n.t });
    const hostValidate = customValidate;
    return (values: Record<string, unknown>) => {
      const fieldErrors = fieldValidator(values) ?? {};
      const customErrors = hostValidate ? (hostValidate(values) ?? {}) : {};
      const merged = { ...fieldErrors, ...customErrors };
      return Object.keys(merged).length > 0 ? merged : null;
    };
  });
  const hasFieldConvert = $derived(!!formConvertValues || !!fieldCodecs || formFields.some((f) => !!f.convertValue));
  const hasFieldTransform = $derived(omitNil || syncToUrl || !!formTransformValues || !!fieldCodecs || formFields.some((f) => !!f.transform));

  // ─── useForm: single source of truth for values, errors, tainted ──
  const form = useForm(definedReactiveOptions({
    get resource() { void activeRendering; return binding.resource; },
    get action() { return mode; },
    get id() { return id; },
    get defaultValues() { return defaults; },
    get enabled() { return allowed; },
    get dataProviderName() { return binding.dataProviderName; },
    get redirect() { return redirect; },
    warnWhenUnsavedChanges: true,
    errorNotification: false,
    get autoSave() { return autoSave; },
    get validate() { return validator; },
    get convertValues() {
      return hasFieldConvert
        ? (vals: Record<string, unknown>) => applyConvertValues(formFields, fieldCodecs ? applyFormInboundConverters(vals, fieldCodecs) : vals, formConvertValues)
        : undefined;
    },
    get transformValues() {
      return hasFieldTransform
        ? (vals: Record<string, unknown>) => {
            const codecTransformed = fieldCodecs ? applyFormSubmitTransforms(vals, fieldCodecs) : vals;
            const next = applyTransformValues(formFields, codecTransformed, formTransformValues);
            if (syncToUrl) writeUrlFormValues(next);
            return omitNil ? omitNilValues(next) : next;
          }
        : undefined;
    },
    get onMutationSuccess() {
      const callback = onSuccess;
      return callback ? () => callback() : undefined;
    },
  }));
  const errorEntries = $derived(formFields.flatMap(field => {
    const message = form.errors[field.key];
    return typeof message === 'string' && message.length > 0
      ? [{ fieldKey: field.key, label: field.label || field.key, message }] : [];
  }));

  const authoritativeDraft = $derived.by(() => {
    try {
      return { ok: true, values: form.ready && activeRendering ? activeRendering.draft(mode, form.values) : form.values };
    } catch {
      return { ok: false, values: {} };
    }
  });

  // 为子表单中的 FormDependency / ProFormFieldSet 提供当前表单值上下文
  provideFormValuesContext({
    get values() {
      return (authoritativeDraft.values as Record<string, unknown>) ?? {};
    },
    setFieldValue: (name, value) => {
      form.setFieldValue(name, value);
    },
  });
  let acceptedDraft = $state.raw<{
    snapshot: typeof authoritativeDraft;
    values: Record<string, unknown>;
  }>();
  // 仅回显本次写入已确认的 UI 身份；新的 Core 快照使缓存立即失效。
  const renderedDraft = $derived(acceptedDraft?.snapshot === authoritativeDraft
    ? { ok: authoritativeDraft.ok, values: acceptedDraft.values }
    : authoritativeDraft);

  // ─── Submission error (non-field, e.g. network error) ─────────────
  let submitError = $state<string | null>(null);
  let formElement = $state.raw<HTMLFormElement>();
  const scope = $derived({
    contract: binding.resource, id, mode, allowed,
    provider: context.providers?.[binding.dataProviderName], meta: binding.meta,
    tenant: context.tenantCacheKey?.__svadminTenant, auth: context.authProvider,
    session: captureAuthSession(context.authProvider),
  });
  let mounted = true;
  const currentScope = (origin: typeof scope) => mounted && scope === origin && origin.session.isCurrent();

  // ─── Host-owned draft contract ────────────────────────────────────
  const collectDraftOutput = () => collectAllowlistedDraftSnapshot(draftFields, formFields, form.values);
  const draftSignature = (draft: Record<string, unknown> | undefined) => (draft === undefined ? 'undefined' : JSON.stringify(draft));

  export function restoreDraft(candidate: Record<string, unknown>): boolean {
    if (!mounted || !currentScope(scope) || !form.ready || !allowed || isReadonly || form.submitting || uploadBlocked) return false;
    const values = parseAllowlistedDraftRestore(candidate, draftFields, formFields);
    if (!values) return false;
    form.setValues(values, { taint: true });
    return true;
  }

  let dirtyDiffOpen = $state(false);
  let baselineSnapshot = $state.raw<Record<string, unknown>>({});
  const dirtyDiffCfg = $derived(resolveConfirmDirtyDiffOptions(confirmDirtyDiff));
  const activeDirtyChanges = $derived(dirtyDiffCfg.enabled ? computeFormDirtyDiff(baselineSnapshot, renderedDraft.values, { ...dirtyDiffCfg, fieldLabels: { ...buildFieldLabelMap(formFields), ...(dirtyDiffCfg.fieldLabels ?? {}) } }) : []);
  $effect(() => { if (form.ready && !form.isTainted()) baselineSnapshot = { ...renderedDraft.values }; });

  let lastDraftScope: typeof scope | undefined;
  let lastDraftCallback: AutoFormProps['onDraftChange'];
  let lastDraftSignature: string | undefined;
  $effect(() => {
    const origin = scope;
    const fields = draftFields;
    const callback = onDraftChange;
    const ready = form.ready;
    const permitted = allowed;
    const readonly = isReadonly;
    const submitting = form.submitting;
    const renderingOk = renderedDraft.ok;
    if (!fields || fields.length === 0 || !callback) return;
    if (!currentScope(origin)) return;
    const usable = ready && permitted && !readonly && !submitting && renderingOk;
    const output = usable ? collectDraftOutput() : undefined;
    const signature = draftSignature(output);
    if (lastDraftScope !== origin || lastDraftCallback !== callback) {
      lastDraftScope = origin;
      lastDraftCallback = callback;
      lastDraftSignature = undefined;
    }
    if (lastDraftSignature === signature) return;
    lastDraftSignature = signature;
    untrack(() => callback(output));
  });

  let submission: object | undefined;
  interface UploadState { busy: boolean; unresolved: boolean }
  // 按字段记录上传队列：busy 阻止提交并驱动 loading，unresolved 阻止提交。
  let uploadStates = $state<Record<string, UploadState>>({});
  const uploadPending = $derived(Object.values(uploadStates).some(state => state.busy));
  const uploadBlocked = $derived(Object.values(uploadStates).some(state => state.busy || state.unresolved));
  let lastDirty: boolean | undefined;
  let lastDirtyScope: typeof scope | undefined;
  $effect(() => {
    const origin = scope;
    const dirty = form.isTainted() || uploadBlocked;
    if (!currentScope(origin)) return;
    if (lastDirtyScope !== origin) {
      lastDirtyScope = origin;
      lastDirty = undefined;
    }
    if (lastDirty === dirty) return;
    lastDirty = dirty;
    untrack(() => onDirtyChange?.(dirty));
  });
  // 记录/provider/auth 作用域变化时，只重挂载文件字段并丢弃旧回执。
  let resetEpoch = $state(0);
  const fileScopeKey = $derived({ scope, resetEpoch, upload, cancelUpload });
  $effect(() => {
    void fileScopeKey;
    uploadStates = {};
  });
  $effect(() => {
    void scope;
    submission = undefined;
    submitError = null;
    confirmOpen = false;
    pendingNavigation = null;
    uploadStates = {};
  });
  const setUploadState = $derived.by(() => {
    const origin = scope;
    const originFileScope = fileScopeKey;
    return (fieldKey: string, state: UploadState) => {
      if (!currentScope(origin) || fileScopeKey !== originFileScope) return;
      const previous = uploadStates[fieldKey];
      if (previous?.busy === state.busy && previous?.unresolved === state.unresolved) return;
      uploadStates = { ...uploadStates, [fieldKey]: state };
    };
  });
  let hydratedScopeKey = '';
  let lastProRequest: (() => Promise<Record<string, unknown>>) | undefined = undefined;
  $effect(() => {
    if (!form.ready || !allowed || isReadonly) return;
    const nextScopeKey = `${resourceName}::${String(id ?? '')}::${mode}`;
    if (hydratedScopeKey === nextScopeKey && lastProRequest === proRequest) return;
    hydratedScopeKey = nextScopeKey;
    lastProRequest = proRequest;
    if (syncToUrl) {
      const fromUrl = readUrlFormValues(formFields);
      if (Object.keys(fromUrl).length > 0) form.setValues(fromUrl, { taint: false });
    }
    if (proRequest) {
      void Promise.resolve(proRequest()).then((loaded) => {
        if (mounted && hydratedScopeKey === nextScopeKey && loaded && typeof loaded === 'object') {
          form.setValues(loaded, { taint: false });
        }
      }).catch(() => {});
    }
  });
  $effect(() => () => { mounted = false; submission = undefined; });

  function fieldErrorId(fieldKey: string): string {
    return `${instanceId}-${resourceName}-${fieldKey}-error`;
  }

  function focusFirstInvalidField(): void {
    if (!formElement) return;
    for (const field of formElement.querySelectorAll<HTMLElement>('[data-svadmin-form-field]')) {
      const key = field.getAttribute('data-svadmin-field-key');
      const error = key ? form.errors[key] : undefined;
      const definition = key ? formFields.find(fieldDefinition => fieldDefinition.key === key) : undefined;
      if (typeof error === 'string' && error.length > 0) {
        activateFieldAncestorContainers(field, formElement);
        if (scrollToFirstError) scrollFieldIntoView(field);
        if (focusFirstActionableControl(field, definition, !fieldRenderer)) return;
      }
    }
  }

  function focusField(fieldKey: string): void {
    const field = formElement?.querySelector<HTMLElement>(
      `[data-svadmin-form-field][data-svadmin-field-key="${CSS.escape(fieldKey)}"]`,
    );
    if (field && formElement) { activateFieldAncestorContainers(field, formElement); focusFirstActionableControl(field, formFields.find(definition => definition.key === fieldKey), !fieldRenderer); }
  }

  const runDirectSubmit = $derived.by(() => {
    const current = scope;
    return async () => {
      if (!currentScope(current) || !allowed || isReadonly || !form.ready || form.submitting || uploadBlocked || submission) return;
      const token = {};
      submission = token;
      submitError = null;
      try {
        await form.submit();
      } catch {
        if (submission === token && currentScope(current)) {
          submitError = i18n.t('common.operationFailed');
          queueMicrotask(() => { if (currentScope(current)) focusFirstInvalidField(); });
        }
      } finally {
        if (submission === token) submission = undefined;
      }
    };
  });
  const handleSubmit = $derived.by(() => {
    const current = scope;
    return async () => {
      if (!currentScope(current) || !allowed || isReadonly || !form.ready || form.submitting || uploadBlocked || submission) return;
      if (dirtyDiffCfg.enabled && activeDirtyChanges.length > 0 && !validator(renderedDraft.values)) { dirtyDiffOpen = true; return; }
      await runDirectSubmit();
    };
  });
  const submitEvent = $derived.by(() => {
    const submit = handleSubmit;
    return (event: Event) => { event.preventDefault(); void submit(); };
  });
  const fieldChange = $derived.by(() => {
    const origin = scope;
    return (key: string) => (value: unknown) => {
      if (!currentScope(origin) || !form.ready || !allowed || isReadonly) return;
      const previous = renderedDraft.values;
      form.setFieldValue(key, withoutArrayFieldMetadata(value));
      if (currentScope(origin) && authoritativeDraft.ok) {
        acceptedDraft = {
          snapshot: authoritativeDraft,
          values: { ...previous, [key]: value },
        };
      }
    };
  });
  const retry = $derived.by(() => {
    const origin = scope;
    const refetch = form.query.refetch;
    return () => { if (currentScope(origin)) void refetch().catch(() => {}); };
  });
  const queryClient = useQueryClient();
  function refreshPermission() {
    const resource = resourceName;
    void queryClient.invalidateQueries({
      predicate: query => {
        const parsed = parseQueryKey(query.queryKey);
        return parsed?.kind === 'access' && parsed.resource === resource;
      },
    }).catch(() => {});
  }

  // 显式 reset 入口：宿主通过 bind:this 调用，恢复 Core 初始草稿并清理本实例
  // 的提交令牌/提示；不触发导航，也不改变只读或未授权状态。
  export function reset(): void {
    if (!allowed || isReadonly) return;
    submission = undefined;
    submitError = null;
    // reset 后基线不再 tainted，旧的关闭保护与其待执行导航必须一起退休，
    // 否则后续确认会执行 reset 前捕获的导航。
    confirmOpen = false;
    pendingNavigation = null;
    uploadStates = {};
    // reset token 重挂载文件字段：旧 FileUpload 会按 unmount 回收在途上传。
    resetEpoch += 1;
    form.reset();
  }

  const pageTitle = $derived(
    mode === 'create'
      ? `${i18n.t('common.create')}${resource.label}`
      : mode === 'clone'
      ? `${i18n.t('common.clone')} ${resource.label}`
      : mode === 'show'
      ? `${i18n.t('common.detail')}${resource.label}`
      : `${i18n.t('common.edit')}${resource.label}`
  );

  // ─── Unsaved changes guard ────────────────────────────────────────
  let confirmOpen = $state(false);
  let pendingNavigation: (() => void) | null = null;

  const guardNavigate = $derived.by(() => {
    const origin = scope;
    return (fn: () => void) => {
      if (!currentScope(origin)) return;
      if (form.submitting) return;
      if (form.isTainted() || uploadBlocked) {
        pendingNavigation = () => { if (currentScope(origin)) fn(); };
        confirmOpen = true;
      } else {
        fn();
      }
    };
  });
  const back = $derived.by(() => {
    const guard = guardNavigate;
    const name = resourceName;
    const cancel = onCancel;
    return () => guard(() => cancel ? cancel() : navigation.list(name));
  });

  $effect(() => {
    onNavigationGuardReady?.(guardNavigate);
  });

  const confirmNavigate = $derived.by(() => {
    const origin = scope;
    return () => {
      if (!currentScope(origin)) return;
      confirmOpen = false;
      const navigate = pendingNavigation;
      pendingNavigation = null;
      navigate?.();
    };
  });

  const cancelNavigate = $derived.by(() => {
    const origin = scope;
    return () => {
      if (!currentScope(origin)) return;
      confirmOpen = false;
      pendingNavigation = null;
    };
  });
  bindAutoFormAgentTools({ getResourceName: () => resourceName, getResource: () => resource, getMode: () => mode, getAllowed: () => allowed, getIsReadonly: () => isReadonly, getIsReady: () => form.ready, getIsSubmitting: () => form.submitting, getIsTainted: () => form.isTainted(), getFormFields: () => formFields, getValues: () => (renderedDraft.ok ? renderedDraft.values : {}), getErrors: () => form.errors, setFieldValue: (k, v) => fieldChange(k)(v), resetForm: reset, submitForm: () => handleSubmit() });
</script>

<div
  class="space-y-6"
  data-svadmin-component="AutoForm"
  data-svadmin-resource={resourceName}
  data-svadmin-rendering-resource={activeRendering?.resource.name}
  data-svadmin-rendering-kind={activeRendering ? 'form' : undefined}
>
  {#if showHeader}
    <div class="flex items-center gap-4">
      <TooltipButton tooltip={i18n.t('common.back')} onclick={back}><ArrowLeft class="h-5 w-5" aria-hidden="true" /></TooltipButton>
      <h1 class="text-xl font-semibold text-foreground">{pageTitle}</h1>
      {#if headerContent}{@render headerContent()}{/if}
      {#if form.isTainted()}<Badge variant="outline" role="status" aria-live="polite" class="border-warning/30 bg-warning/10 text-warning-foreground">{i18n.t('common.unsaved')}</Badge>{/if}
    </div>
  {/if}
  {#if form.loading || permissionPending}
    <div class="max-w-4xl space-y-6">
      <div class="rounded-lg shadow-sm ring-1 ring-border/10 p-6 space-y-5">
        {#each Array(4) as _, _i (_i)}<div class="space-y-2"><Skeleton class="h-4 w-24" /><Skeleton class="h-10 w-full" /></div>{/each}
      </div>
    </div>
  {:else if !allowed}
    {#if permissionError}<p role="alert">{i18n.t('common.permissionUnavailable')}</p><Button type="button" variant="outline" onclick={refreshPermission}>{i18n.t('common.retry')}</Button>{:else}<p role="alert">{i18n.t('common.permissionDenied')}</p>{/if}
  {:else if !form.ready && form.error}
    <p role="alert">{i18n.t('common.operationFailed')}</p><Button type="button" variant="outline" onclick={retry}>{i18n.t('common.retry')}</Button>
  {:else if !renderedDraft.ok}
    <p role="alert">{i18n.t('common.operationFailed')}</p>
  {:else if form.ready}
    {#if isReadonly && readonlyMode === 'descriptions'}
      <AutoFormReadonlyView
        fields={formFields}
        {groups}
        {hasGroups}
        values={renderedDraft.values}
        columns={effectiveColumns}
        {layout}
      />
    {:else}
    <form
      bind:this={formElement}
      onsubmit={submitEvent}
      data-form-layout={layout}
      data-label-align={labelAlign}
      style={formLayoutStyle(labelWidth, labelCol)}
      class="max-w-4xl space-y-6"
      novalidate
    >
      {#if submitError}
        <div transition:slide={{ duration: 300, axis: 'y' }} class="svadmin-shake">
          <Alert.Root variant="destructive">
            <AlertCircle class="h-4 w-4" aria-hidden="true" />
            <Alert.Description>{submitError}</Alert.Description>
          </Alert.Root>
        </div>
      {/if}

      {#if showErrorSummary && errorEntries.length > 0}
        <ErrorSummary
          errors={errorEntries}
          title={i18n.t('common.formErrors')}
          id={`${instanceId}-error-summary`}
          onfocusfield={focusField}
        />
      {/if}

      {#if hasGroups}
        {#each groups as group, index (group.name || index)}
          <AutoFormGroupCard
            {group}
            {index}
            values={renderedDraft.values}
            errors={form.errors}
            {spanByKey}
            {isReadonly}
            {fileScopeKey}
            {upload}
            {cancelUpload}
            collapsible={collapsibleGroups}
            defaultCollapsed={defaultCollapsedGroups.includes(group.name)}
            {grid}
            {rowProps}
            {colProps}
            {fields}
            {fieldRenderer}
            {groupExtra}
            {errorDisplay}
            {fieldChange}
            {fieldErrorId}
            onUploadStateChange={(key: string, state: UploadState) => setUploadState(key, state)}
          />
        {/each}
      {:else}
        <Card.Root class="border-border/40 shadow-sm">
          <Card.Content class="px-4 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-6">
              <div class={grid ? 'grid grid-cols-24 gap-4' : gridClass} style={grid ? gridRowStyle(rowProps) : undefined} data-svadmin-form-grid data-grid={grid ? 'true' : undefined} data-error-display={errorDisplay} data-columns={effectiveColumns}>
              {#each formFields as field (field.key)}
                {@const customField = fields?.[field.key]}
                <div
                  data-svadmin-form-field
                  data-svadmin-field-key={field.key}
                  data-svadmin-field={field.key}
                  data-svadmin-field-type={field.type}
                  style={grid ? (gridColStyle(field.colProps ?? colProps) ?? 'grid-column: span 24 / span 24;') : undefined}
                  class={cn('relative', !grid && effectiveColumns > 1 && isFullWidthField(field) && 'col-span-full', !grid && spanClass(spanByKey.get(field.key)), !!form.errors[field.key] && 'border-destructive')}
                >
                  {#if customField}
                    {@render customField({
                      field,
                      value: renderedDraft.values[field.key],
                      onchange: fieldChange(field.key),
                      disabled: isReadonly,
                      invalid: !!form.errors[field.key],
                    })}
                  {:else if fieldRenderer}
                    {@render fieldRenderer({ field, value: renderedDraft.values[field.key], onchange: fieldChange(field.key) })}
                  {:else}
                  <FieldRenderer
                    {field}
                    value={renderedDraft.values[field.key]}
                    onchange={fieldChange(field.key)}
                    invalid={!!form.errors[field.key]}
                      {...definedOptions({ "errorId": form.errors[field.key] ? fieldErrorId(field.key) : undefined })}
                      disabled={isReadonly}
                      fileReferenceMode
                      {fileScopeKey}
                      {...definedOptions({ upload, cancelUpload })}
                      onUploadStateChange={(state: UploadState) => setUploadState(field.key, state)}
                    />
                  {/if}
                  {#if form.errors[field.key]}
                    <p id={fieldErrorId(field.key)} data-svadmin-field-error data-error-mode={errorDisplay} class={errorDisplay === 'popover' ? 'pointer-events-none absolute end-0 -top-1 z-20 max-w-[16rem] truncate rounded border border-destructive/40 bg-popover px-2 py-0.5 text-xs text-destructive shadow-md' : 'text-destructive text-[0.8125rem] mt-1'} role="alert" aria-live="polite">{form.errors[field.key]}</p>
                  {/if}
                </div>
              {/each}
            </div>
          </Card.Content>
        </Card.Root>
      {/if}

      <div class="flex items-center gap-3">
        {#if autoSave?.enabled}
          <AutoSaveIndicator
            status={form.autoSave.status === 'saving' ? 'loading' : form.autoSave.status === 'saved' ? 'success' : form.autoSave.status === 'error' ? 'error' : 'idle'}
            error={form.autoSave.error?.message ?? ''}
          />
        {/if}
        {#if submitter === false}
          <!-- submitter suppressed -->
        {:else if typeof submitter === 'object' && submitter.render}
          {@render submitter.render({ submit: () => void handleSubmit(), reset: () => form.reset(), submitting: form.submitting, values: renderedDraft.values })}
        {:else if formActions && !isReadonly}
          {@render formActions({ isLoading: form.submitting || uploadPending, isDisabled: form.submitting || uploadBlocked, onSubmit: handleSubmit })}
        {:else if !isReadonly}
          {@const submitCfg = typeof submitter === 'object' ? submitter : undefined}
          <Button type="submit" size="default" disabled={form.submitting || uploadBlocked || Boolean(submitCfg?.submitButtonProps?.disabled)}>
            {#if form.submitting || submitCfg?.submitButtonProps?.loading}<Loader2 class="h-4 w-4 animate-spin" data-icon="inline-start" aria-hidden="true" />{:else}<Save class="h-4 w-4" data-icon="inline-start" aria-hidden="true" />{/if}
            {submitCfg?.searchConfig?.submitText ?? i18n.t('common.save')}
          </Button>
          {#if !submitCfg?.resetButtonProps?.hidden}
            <Button type="button" variant="outline" size="default" disabled={Boolean(submitCfg?.resetButtonProps?.disabled)} onclick={submitCfg?.searchConfig?.resetText ? () => { form.reset(); } : back}>
              {submitCfg?.searchConfig?.resetText ?? i18n.t('common.cancel')}
            </Button>
          {/if}
        {/if}
      </div>
    </form>
    {/if}
  {/if}
</div>

<ConfirmDialog
  open={confirmOpen}
  message={i18n.t('common.unsavedChanges')}
  confirmText={i18n.t('common.confirm')}
  onconfirm={confirmNavigate}
  oncancel={cancelNavigate}
/>
{#if dirtyDiffCfg.enabled}
  <FormDirtyDiffModal bind:open={dirtyDiffOpen} title={dirtyDiffCfg.title} changes={activeDirtyChanges} locale={i18n.locale} confirmLoading={form.submitting} onRevertField={dirtyDiffCfg.allowFieldRevert ? (f: string, prev: unknown) => fieldChange(f)(prev) : undefined} onCancel={() => { dirtyDiffOpen = false; }} onConfirm={async () => { dirtyDiffOpen = false; await runDirectSubmit(); }} />
{/if}
