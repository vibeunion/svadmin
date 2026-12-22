<script module lang="ts">
  export { default as StepForm } from './pro-form/StepsFormStepForm.svelte';
</script>

<script lang="ts">
  import { definedOptions, definedReactiveOptions } from '@svadmin/core/options';

  import { fly } from 'svelte/transition';
  import { setContext, tick, untrack, type Snippet } from 'svelte';
  import { captureAdminContext, captureAuthSession, deriveValidator, useStepsForm, useResourceContract, getContractFormFields, useCan } from '@svadmin/core';
  import type { FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';

  import { Button } from './ui/button/index.js';
  import * as Card from './ui/card/index.js';
  import { Badge } from './ui/badge/index.js';
  import StepsFormIndicators from './pro-form/StepsFormIndicators.svelte';
  import StepsFormSubmitter from './pro-form/StepsFormSubmitter.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { Skeleton } from './ui/skeleton/index.js';
  import type { StepDef } from './steps-form-types.js';
  import { withoutArrayFieldMetadata } from './fields/array-field-metadata.js';
  import type { FormRule } from './form-context.svelte.js';
  import { gridRowStyle, type ProFormColProps, type ProFormRowProps } from './auto-form-pro-utils.js';
  import { applyProFormTransforms, getProFormPathValue, isProFormThenable, normalizeProFormFieldName, provideProFormContext, runFieldValidationRulesSyncOrAsync, setProFormPathValue, STEPS_FORM_CTX_KEY, type ProFormContextValue, type ProFormFieldName, type ProFormInstance, type ProFormValueHook, type RegisteredStepFormEntry, type StepsFormStepsProps } from './pro-form/pro-form-context.svelte.js';
  import { provideFormValuesContext } from './form-values-context.js';
  import { applyStepsConvertValues, createStepsProFormInstance, findFirstErrorStepIndex, focusFirstActionableControlInField, getDefaultForStepFieldType } from './pro-form/steps-form-helpers.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';

  const i18n = useTranslation();

  interface Props {
    resourceName?: string | undefined;
    id?: string | number | undefined;
    mode?: 'create' | 'edit';
    steps?: StepDef[] | undefined;
    current?: number | undefined;
    bordered?: boolean | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
    labelWidth?: number | string | undefined;
    labelAlign?: 'left' | 'right' | undefined;
    grid?: boolean | undefined;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    initialValues?: Record<string, unknown> | undefined;
    destroyInactiveStep?: boolean | undefined;
    stepsProps?: StepsFormStepsProps | undefined;
    containerStyle?: string | undefined;
    formMapRef?: ((ref: { getValues: () => Record<string, unknown>; setValues: (patch: Record<string, unknown>) => void; reset: () => void; gotoStep: (step: number) => Promise<boolean> }) => void) | undefined;
    stepsRender?: Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]> | undefined;
    stepFormRender?: Snippet<[{ step: StepDef; index: number; values: Record<string, unknown>; setValue: (key: string, val: unknown) => void; fields: FieldDefinition[] }]> | undefined;
    onFinish?:
      | ((values: Record<string, unknown>) => boolean | undefined | Promise<boolean | undefined>)
      | ((values: Record<string, unknown>) => void)
      | ((values: Record<string, unknown>) => Promise<void>)
      | undefined;
    onSuccess?: (() => void) | undefined;
    onStepChange?: ((step: number) => void) | undefined;
    onStepFinish?: (stepIndex: number, values: Record<string, unknown>) => Promise<boolean | undefined> | boolean | undefined;
    submitter?: Snippet<[{ step: number; total: number; prev: () => void; next: () => void; submit: () => void; submitting: boolean }]> | false;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'StepsForm'>> | undefined; styles?: SemanticSlotResolver<SemanticSlotsFor<'StepsForm'>> | undefined; style?: string | undefined; class?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    resourceName,
    id,
    mode = 'create',
    steps: stepsProp = [],
    current = $bindable<number | undefined>(undefined),
    bordered = true,
    layout = 'vertical',
    labelWidth,
    labelAlign = 'left',
    grid = false,
    rowProps,
    colProps,
    initialValues = {},
    destroyInactiveStep = false,
    stepsProps,
    containerStyle,
    formMapRef,
    stepsRender,
    stepFormRender,
    onFinish,
    onSuccess,
    onStepChange,
    onStepFinish,
    submitter, classNames, styles, style, class: className = '',
    children,
  }: Props = $props();
  const config = useComponentConfig();
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'StepsForm', props: { mode, bordered, layout, grid }, baseStyles: { root: [containerStyle, style].filter(Boolean).join('; ') || undefined }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));

  let registeredSteps = $state<RegisteredStepFormEntry[]>([]);
  const steps = $derived<StepDef[]>(
    stepsProp.length > 0
      ? stepsProp
      : registeredSteps.map((entry) => ({
          title: entry.title,
          ...(entry.description ? { description: entry.description } : {}),
          fields: [],
        })),
  );
  const hasDeclarativeSteps = $derived(stepsProp.length === 0 && registeredSteps.length > 0);
  const hasResource = untrack(() => Boolean(resourceName));
  const resolvedResourceName = untrack(() => resourceName ?? '');
  const adminContext = hasResource ? captureAdminContext() : undefined;
  const binding = hasResource ? useResourceContract(() => resolvedResourceName) : undefined;

  const resource = $derived(
    hasResource && adminContext && resolvedResourceName
      ? adminContext.getResource(resolvedResourceName)
      : { name: 'standalone', label: 'Steps', primaryKey: 'id', fields: steps.flatMap((s) => s.fieldDefinitions ?? []), canCreate: true, canEdit: true },
  );
  const primaryKey = $derived(resource.primaryKey ?? 'id');
  const writableFields = $derived(
    hasResource && binding
      ? getContractFormFields(binding.resource, mode)
      : resource.fields.map((f) => f.key),
  );
  const permission = hasResource
    ? useCan(() => definedOptions({ resource: resolvedResourceName, action: mode, id }))
    : { allowed: true, isLoading: false, isError: false, error: null };
  const allowed = $derived(permission.allowed && (mode === 'create' ? resource.canCreate !== false : resource.canEdit !== false));

  const writableFieldSet = $derived(new Set(writableFields));
  const fieldsByKey = $derived(new Map(resource.fields.map((f) => [f.key, f])));

  // All fields used across all steps
  const flatStepsFields = $derived(steps.flatMap(s => s.fields)
    .map(key => fieldsByKey.get(key))
    .filter((f): f is FieldDefinition => f != null && writableFieldSet.has(f.key)));
  const validStepFieldKeys = $derived(new Set(
    flatStepsFields
      .filter((field) => field.key !== primaryKey && field.showInForm !== false
        && (mode === 'create' ? field.showInCreate !== false : field.showInEdit !== false))
      .map((field) => field.key),
  ));
  const configurationValid = $derived(
    !hasResource
      ? true
      : steps.every(step => step.fields.every(key => validStepFieldKeys.has(key))),
  );

  const defaults = $derived((() => {
    const d: Record<string, unknown> = { ...initialValues };
    for (const f of flatStepsFields) if (d[f.key] === undefined) d[f.key] = f.defaultValue ?? getDefaultForStepFieldType(f);
    return d;
  })());

  const validator = $derived(deriveValidator(flatStepsFields, { translate: i18n.t }));

  // Standalone local fallback controller when resourceName is omitted
  let localStep = $state(untrack(() => current ?? 0));
  let localValues = $state<Record<string, unknown>>(untrack(() => ({ ...initialValues })));
  let localErrors = $state<Record<string, string | undefined>>({});
  let localSubmitting = $state(false);

  // ─── useStepsForm: form state + step navigation ──────────────────
  const contractForm = hasResource && binding
    ? useStepsForm(definedReactiveOptions({
        get resource() { return binding.resource; },
        get action() { return mode; },
        get id() { return id; },
        get defaultValues() { return defaults; },
        get steps() { return steps.map(step => ({ fields: step.fields })); },
        get enabled() { return allowed && configurationValid; },
        get dataProviderName() { return binding.dataProviderName; },
        redirect: 'list',
        warnWhenUnsavedChanges: true,
        // 失败已经显示在当前步骤内，不再额外弹一条相同的 toast。
        errorNotification: false,
        get validate() { return validator; },
        get onMutationSuccess() {
          const callback = onSuccess;
          return callback ? () => callback() : undefined;
        },
      }))
    : undefined;

  const proRules = new Map<string, { path: ProFormFieldName; getRules: () => readonly FormRule[] }>();
  const proTransforms = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const proConverts = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const proConvertedKeys = new Set<string>();

  function validateStandaloneKeys(targetKeys: readonly string[]): boolean {
    const result = validator(localValues) ?? {};
    const nextErrors = { ...localErrors };
    let valid = true;
    for (const key of targetKeys) {
      const err = result[key];
      if (err) {
        nextErrors[key] = err;
        valid = false;
      } else {
        Reflect.deleteProperty(nextErrors, key);
      }
    }
    localErrors = nextErrors;
    return valid;
  }

  function applyProFieldValidationResult(key: string, msg: string | undefined): boolean {
    if (msg) {
      localErrors = { ...localErrors, [key]: msg };
      return false;
    }
    if (localErrors[key]) {
      const { [key]: _drop, ...rest } = localErrors;
      localErrors = rest;
    }
    return true;
  }

  function validateProFieldSync(fieldName: ProFormFieldName): boolean | Promise<boolean> {
    const key = normalizeProFormFieldName(fieldName) ?? '';
    const entry = proRules.get(key);
    if (!entry) return true;
    const msg = runFieldValidationRulesSyncOrAsync(key, getProFormPathValue(localValues, entry.path), entry.getRules(), localValues);
    if (isProFormThenable<string | undefined>(msg)) {
      return msg.then((resolved) => applyProFieldValidationResult(key, resolved));
    }
    return applyProFieldValidationResult(key, msg);
  }

  async function validateProField(fieldName: ProFormFieldName): Promise<boolean> {
    return validateProFieldSync(fieldName);
  }

  async function validateAllProFields(): Promise<boolean> {
    let ok = true;
    for (const entry of proRules.values()) {
      if (!(await validateProField(entry.path))) ok = false;
    }
    return ok;
  }

  const form = contractForm ?? {
    get ready() { return true; },
    get loading() { return false; },
    get error() { return null; },
    get submitting() { return localSubmitting; },
    get isDirty() { return Object.keys(localValues).length > 0; },
    get values() { return localValues; },
    get errors() { return localErrors; },
    query: { isError: false, refetch: async () => undefined },
    setFieldValue(k: string, v: unknown) {
      localValues = { ...localValues, [k]: v };
      if (localErrors[k]) {
        const { [k]: _drop, ...rest } = localErrors;
        localErrors = rest;
      }
    },
    reset() {
      proConvertedKeys.clear();
      localValues = applyStepsConvertValues({ ...initialValues }, proConverts, proConvertedKeys);
      localErrors = {};
      localStep = 0;
      current = 0;
    },
    async submit() {
      const allKeys = steps.flatMap((s) => s.fields);
      if (!validateStandaloneKeys(allKeys)) return;
      if (!(await validateAllProFields())) {
        if (hasDeclarativeSteps) {
          const curEntry = registeredSteps[current ?? localStep];
          const curHasErr = (curEntry?.getFieldKeys?.() ?? []).some((k) => Boolean(localErrors[k]));
          if (!curHasErr) {
            const firstErrIdx = findFirstErrorStepIndex(registeredSteps, localErrors);
            if (firstErrIdx >= 0 && firstErrIdx !== (current ?? localStep)) {
              localStep = firstErrIdx;
              if (current !== undefined) current = firstErrIdx;
              onStepChange?.(firstErrIdx);
            }
          }
        }
        return;
      }
      localSubmitting = true;
      try {
        const transformed = applyProFormTransforms(localValues, proTransforms);
        const ok = await onFinish?.(transformed);
        if (ok !== false) onSuccess?.();
      } finally {
        localSubmitting = false;
      }
    },
    steps: {
      get currentStep() { return current ?? localStep; },
      get totalSteps() { return steps.length; },
      gotoStep(s: number) {
        const cur = current ?? localStep;
        const clamped = Math.max(0, Math.min(steps.length - 1, s));
        if (clamped > cur) {
          for (let idx = cur; idx < clamped; idx += 1) {
            if (!validateStandaloneKeys(steps[idx]?.fields ?? [])) {
              localStep = idx;
              if (current !== undefined) current = idx;
              return false;
            }
          }
        }
        localStep = clamped;
        if (current !== undefined) current = clamped;
        return true;
      },
      nextStep() {
        const cur = current ?? localStep;
        if (!validateStandaloneKeys(steps[cur]?.fields ?? [])) return false;
        const next = Math.min(steps.length - 1, cur + 1);
        localStep = next;
        if (current !== undefined) current = next;
        return true;
      },
    },
  };

  const stepsProFormInstance: ProFormInstance = createStepsProFormInstance({
    getValues: () => form.values as Record<string, unknown>,
    setFieldValue: (n, v) => {
      if (hasResource) form.setFieldValue(normalizeProFormFieldName(n) ?? '', v);
      else {
        localValues = setProFormPathValue(localValues, n, v);
        const key = normalizeProFormFieldName(n) ?? '';
        if (localErrors[key]) {
          const { [key]: _drop, ...rest } = localErrors;
          localErrors = rest;
        }
      }
    },
    reset: () => reset(),
    validateField: validateProField,
    validateAll: validateAllProFields,
    submit: async () => { await form.submit(); },
    getRulesEntries: () => proRules.values(),
    getErrors: () => localErrors,
    normalizeName: normalizeProFormFieldName,
    getPathValue: getProFormPathValue,
  });

  provideFormValuesContext({
    get values() { return form.values as Record<string, unknown>; },
    setFieldValue: (k, v) => stepsProFormInstance.setFieldValue(k, v),
  });

  const stepsProFormCtx: ProFormContextValue = provideProFormContext({
    get values() { return form.values as Record<string, unknown>; },
    get errors() { return form.errors; },
    get readonly() { return false; },
    get disabled() { return false; },
    get layout() { return layout; },
    get labelWidth() { return labelWidth; },
    get labelAlign() { return labelAlign; },
    get grid() { return grid; },
    get colProps() { return colProps; },
    get submitting() { return form.submitting; },
    get formRef() { return stepsProFormInstance; },
    getValue: (n) => stepsProFormInstance.getFieldValue(n),
    setValue: (n, v) => stepsProFormInstance.setFieldValue(n, v),
    getPathValue: (n) => stepsProFormInstance.getFieldValue(n),
    setPathValue: (n, v) => stepsProFormInstance.setFieldValue(n, v),
    registerField: (n, getRules) => {
      const key = normalizeProFormFieldName(n) ?? '';
      if (!key) return () => {};
      proRules.set(key, { path: n, getRules });
      return () => proRules.delete(key);
    },
    registerTransform: (n, fn) => {
      const key = normalizeProFormFieldName(n) ?? '';
      if (!key) return () => {};
      proTransforms.set(key, { path: n, fn });
      return () => proTransforms.delete(key);
    },
    registerConvertValue: (n, fn) => {
      const key = normalizeProFormFieldName(n) ?? '';
      if (!key) return () => {};
      proConverts.set(key, { path: n, fn });
      untrack(() => {
        if (!proConvertedKeys.has(key) && !hasResource && getProFormPathValue(localValues, n) !== undefined) {
          proConvertedKeys.add(key);
          const cur = getProFormPathValue(localValues, n);
          const converted = fn(cur, localValues);
          if (converted !== cur) localValues = setProFormPathValue(localValues, n, converted);
        }
      });
      return () => proConverts.delete(key);
    },
    notifyFieldBlur: (n) => { void validateProField(n); },
    validateField: validateProField,
    validateFieldSync: validateProFieldSync,
    validateAll: validateAllProFields,
    reset: () => reset(),
    submit: async () => { await form.submit(); },
  });

  setContext(STEPS_FORM_CTX_KEY, {
    registerStep: (entry: RegisteredStepFormEntry) => untrack(() => {
      const existingIdx = registeredSteps.findIndex((s) => s.id === entry.id);
      if (existingIdx >= 0) {
        const prev = registeredSteps[existingIdx];
        if (
          prev
          && prev.name === entry.name
          && prev.title === entry.title
          && prev.description === entry.description
          && prev.stepProps === entry.stepProps
          && prev.onFinish === entry.onFinish
          && prev.validateStep === entry.validateStep
        ) {
          return () => untrack(() => {
            registeredSteps = registeredSteps.filter((s) => s.id !== entry.id);
          });
        }
        registeredSteps = registeredSteps.map((s, idx) => (idx === existingIdx ? entry : s));
      } else {
        registeredSteps = [...registeredSteps, entry];
      }
      return () => untrack(() => {
        registeredSteps = registeredSteps.filter((s) => s.id !== entry.id);
      });
    }),
    isStepActive: (stepId: string) => {
      const idx = registeredSteps.findIndex((s) => s.id === stepId);
      return idx >= 0 && idx === form.steps.currentStep;
    },
    get destroyInactiveStep() { return destroyInactiveStep; },
    proFormCtx: stepsProFormCtx,
  });

  $effect(() => {
    if (current !== undefined && current !== form.steps.currentStep && hasResource) {
      form.steps.gotoStep(current);
    }
  });
  $effect(() => {
    formMapRef?.({
      getValues: () => ({ ...(form.values as Record<string, unknown>) }),
      setValues: (patch) => {
        for (const [k, v] of Object.entries(patch)) form.setFieldValue(k, v);
      },
      reset,
      gotoStep: (s) => navigateToStep(s, rendered),
    });
  });

  const totalSteps = $derived(form.steps.totalSteps);
  const isLastStep = $derived(form.steps.currentStep >= totalSteps - 1);

  // Fields for the current step
  const currentFields = $derived(
    steps[form.steps.currentStep]?.fields
      .map(key => fieldsByKey.get(key))
      .filter((f): f is FieldDefinition => f != null && f.key !== primaryKey && writableFieldSet.has(f.key)) ?? []
  );

  let element = $state.raw<HTMLFormElement>();
  let submitError = $state<string | null>(null);
  let submission = $state.raw<object>();
  const instanceId = $props.id();
  const scope = $derived({
    contract: binding?.resource, id, mode, allowed, configurationValid,
    steps: JSON.stringify(steps), provider: binding && adminContext ? adminContext.providers?.[binding.dataProviderName] : undefined,
    meta: binding?.meta, tenant: adminContext?.tenantCacheKey?.__svadminTenant,
    auth: adminContext?.authProvider, router: adminContext?.routerProvider,
    session: adminContext ? captureAuthSession(adminContext.authProvider) : { isCurrent: (): boolean => true },
  });
  const rendered = $derived({ scope, step: form.steps.currentStep });
  const authoritativeDraft = $derived({ scope, values: form.values });
  let acceptedDraft = $state.raw<{
    snapshot: typeof authoritativeDraft;
    values: Record<string, unknown>;
  }>();
  // 仅回显本次写入已确认的 UI 身份；新的 Core 快照使缓存立即失效。
  const renderedValues = $derived(acceptedDraft?.snapshot === authoritativeDraft
    ? acceptedDraft.values : authoritativeDraft.values);
  let mounted = true;
  let confirmation = $state.raw<typeof rendered>();
  const currentRendered = (origin: typeof rendered) => mounted && origin === rendered &&
    origin.scope.session.isCurrent() && form.ready;
  const confirmOpen = $derived(confirmation !== undefined && currentRendered(confirmation));
  $effect(() => {
    void scope;
    submitError = null;
    submission = undefined;
    confirmation = undefined;
  });
  $effect(() => () => { mounted = false; submission = undefined; confirmation = undefined; });
  function errorId(field: string): string { return `${instanceId}-${resolvedResourceName || 'steps'}-step-${field}-error`; }
  async function focusInvalid(origin: typeof scope) {
    await tick();
    if (!mounted || scope !== origin || !origin.session.isCurrent() || !element?.isConnected) return;
    // 嵌套数组的子字段键不属于当前步骤的顶层错误。
    for (const field of element.querySelectorAll<HTMLElement>(':scope > [data-svadmin-field]')) {
      const key = field.getAttribute('data-svadmin-field-key');
      if (key && form.errors[key] && focusFirstActionableControlInField(field)) return;
    }
  }
  function failStepNav(idx: number, origin: typeof rendered, focus = false): false {
    localStep = idx;
    if (current !== undefined) current = idx;
    if (idx !== origin.step) onStepChange?.(idx);
    if (focus) void focusInvalid(origin.scope);
    return false;
  }

  function advanceStepNav(idx: number, targetLimit: number, step: number, origin: typeof rendered): boolean | Promise<boolean> {
    if (idx >= targetLimit) {
      if (!form.steps.gotoStep(step)) {
        void focusInvalid(origin.scope);
        return false;
      }
      onStepChange?.(form.steps.currentStep);
      return true;
    }
    const stepEntry = hasDeclarativeSteps ? registeredSteps[idx] : undefined;
    const afterEntryFinish = (): boolean | Promise<boolean> => {
      if (onStepFinish) {
        const ok = onStepFinish(idx, form.values as Record<string, unknown>);
        if (isProFormThenable<boolean | undefined>(ok)) {
          return ok.then((r) => (r === false || !currentRendered(origin) ? failStepNav(idx, origin) : advanceStepNav(idx + 1, targetLimit, step, origin)));
        }
        if (ok === false || !currentRendered(origin)) return failStepNav(idx, origin);
      }
      return advanceStepNav(idx + 1, targetLimit, step, origin);
    };
    const afterValidate = (): boolean | Promise<boolean> => {
      if (stepEntry?.onFinish) {
        const res = stepEntry.onFinish(form.values as Record<string, unknown>);
        if (isProFormThenable<unknown>(res)) {
          return res.then((r) => (r === false || !currentRendered(origin) ? failStepNav(idx, origin) : afterEntryFinish()));
        }
        if (res === false || !currentRendered(origin)) return failStepNav(idx, origin);
      }
      return afterEntryFinish();
    };
    if (stepEntry) {
      const valid = stepEntry.validateStep();
      if (isProFormThenable<boolean>(valid)) {
        return valid.then((v) => (!v ? failStepNav(idx, origin, true) : afterValidate()));
      }
      if (!valid) return failStepNav(idx, origin, true);
    }
    return afterValidate();
  }

  function navigateToStep(step: number, origin: typeof rendered): Promise<boolean> {
    if (!currentRendered(origin) || !allowed || form.submitting || submission) return Promise.resolve(false);
    submitError = null;
    const targetLimit = step > origin.step ? Math.min(steps.length - 1, step) : origin.step;
    return Promise.resolve(advanceStepNav(origin.step, targetLimit, step, origin));
  }

  const changeStep = $derived.by(() => {
    const origin = rendered;
    return (step: number) => () => navigateToStep(step, origin);
  });
  const fieldChange = $derived.by(() => {
    const origin = rendered;
    return (key: string) => (value: unknown) => {
      if (!currentRendered(origin)) return;
      const previous = renderedValues;
      form.setFieldValue(key, withoutArrayFieldMetadata(value));
      if (currentRendered(origin)) {
        acceptedDraft = {
          snapshot: authoritativeDraft,
          values: { ...previous, [key]: value },
        };
      }
    };
  });
  function leave(origin: typeof rendered) {
    if (!currentRendered(origin)) return;
    confirmation = undefined;
    if (!adminContext || !resolvedResourceName) return;
    void adminContext.navigate(`/${encodeURIComponent(resolvedResourceName)}`).catch(() => {
      if (currentRendered(origin) && element?.isConnected) submitError = i18n.t('common.operationFailed');
    });
  }
  const back = $derived.by(() => {
    const origin = rendered;
    const previous = changeStep(origin.step - 1);
    return () => {
      if (!currentRendered(origin) || form.submitting) return;
      if (origin.step > 0) previous();
      else if (form.isDirty) confirmation = origin;
      else leave(origin);
    };
  });
  const confirmLeave = $derived.by(() => {
    const origin = confirmation;
    return () => { if (origin && confirmation === origin) leave(origin); };
  });
  const cancelLeave = $derived.by(() => {
    const origin = confirmation;
    return () => { if (origin && confirmation === origin) confirmation = undefined; };
  });
  const retry = $derived.by(() => {
    const origin = scope;
    const refetch = form.query.refetch;
    return () => {
      if (mounted && scope === origin && origin.session.isCurrent()) void refetch().catch(() => {});
    };
  });

  // 显式 reset 入口：宿主通过 bind:this 调用，恢复 Core 草稿、步骤导航和本实例
  // 提交提示；不触发导航，也不改变未授权状态。
  export function reset(): void {
    if (!allowed) return;
    submitError = null;
    submission = undefined;
    confirmation = undefined;
    form.reset();
  }

  const handleSubmit = $derived.by(() => {
    const origin = rendered;
    return async () => {
      if (!currentRendered(origin) || !allowed || form.submitting || submission) return;
      submitError = null;
      const activeStepEntry = hasDeclarativeSteps ? registeredSteps[origin.step] : undefined;
      if (activeStepEntry) {
        const stepOk = await activeStepEntry.validateStep();
        if (!stepOk) {
          void focusInvalid(origin.scope);
          return;
        }
        if (activeStepEntry.onFinish) {
          const stepRes = await activeStepEntry.onFinish(form.values as Record<string, unknown>);
          if (stepRes === false || !currentRendered(origin)) return;
        }
      }
      if (!isLastStep) {
        if (onStepFinish) {
          const ok = await onStepFinish(origin.step, form.values as Record<string, unknown>);
          if (ok === false || !currentRendered(origin)) return;
        }
        if (!form.steps.nextStep()) void focusInvalid(origin.scope);
        else onStepChange?.(form.steps.currentStep);
        return;
      }
      if (onStepFinish) {
        const ok = await onStepFinish(origin.step, form.values as Record<string, unknown>);
        if (ok === false || !currentRendered(origin)) return;
      }
      const token = {};
      submission = token;
      try { await form.submit(); }
      catch {
        if (submission === token && mounted && scope === origin.scope && origin.scope.session.isCurrent()) {
          submitError = i18n.t('common.operationFailed');
          void focusInvalid(origin.scope);
        }
      } finally {
        if (submission === token) submission = undefined;
      }
    };
  });
  const submitEvent = $derived.by(() => {
    const submit = handleSubmit;
    return (event: Event) => { event.preventDefault(); void submit(); };
  });
</script>

<div class={cn("space-y-6", slotMap.classes.root, className)} style={slotMap.styles.root} data-svadmin-component="StepsForm">
  {#if permission.isLoading || form.loading}
    <Skeleton class="h-10 w-full" />
  {:else if !allowed || !configurationValid || (!form.ready && form.error)}
    <p role="alert">{i18n.t('common.operationFailed')}</p>
    {#if allowed && configurationValid && form.query.isError}
      <Button type="button" variant="outline" onclick={retry}>
        {i18n.t('common.retry')}
      </Button>
    {/if}
  {:else if form.ready}
  <!-- Step indicators -->
  <StepsFormIndicators
    {steps}
    currentStep={form.steps.currentStep}
    disabled={form.submitting || !!submission}
    {stepsProps}
    stepPropsList={hasDeclarativeSteps ? registeredSteps.map((s) => s.stepProps) : undefined}
    {stepsRender}
    onSelectStep={(idx: number) => { void changeStep(idx)(); }}
  />

  <!-- Step content -->
  {#snippet stepFormBody()}
    <form bind:this={element} class={cn("space-y-5", slotMap.classes.body)} style={[grid ? gridRowStyle(rowProps) : undefined, slotMap.styles.body].filter(Boolean).join("; ") || undefined} novalidate onsubmit={submitEvent} in:fly={{ x: 30, duration: 250 }}>
      {#if submitError || form.error}
        <p role="alert">{submitError ?? i18n.t('common.operationFailed')}</p>
      {/if}
      {#if stepFormRender && steps[form.steps.currentStep]}
        {@render stepFormRender({
          step: steps[form.steps.currentStep] as StepDef,
          index: form.steps.currentStep,
          values: renderedValues,
          setValue: (k, v) => fieldChange(k)(v),
          fields: currentFields,
        })}
      {:else if children}
        {@render children()}
      {:else}
      {#each currentFields as field (field.key)}
        <FieldRenderer
          {field}
          value={renderedValues[field.key]}
          onchange={fieldChange(field.key)}
          invalid={!!form.errors[field.key]}
          {...definedOptions({ errorId: form.errors[field.key] ? errorId(field.key) : undefined })}
        />
        {#if form.errors[field.key]}
          <p id={errorId(field.key)} role="alert" aria-live="polite" class="text-destructive text-[0.8125rem] mt-1">{form.errors[field.key]}</p>
        {/if}
      {/each}
      {/if}

      <StepsFormSubmitter
        currentStep={form.steps.currentStep}
        totalSteps={totalSteps}
        {isLastStep}
        submitting={form.submitting}
        disabled={form.submitting || !!submission}
        {submitter}
        onBack={back}
        onSubmit={() => void handleSubmit()}
      />
    </form>
  {/snippet}

  {#snippet stepContentInner()}
    {#if children}
      {@render stepFormBody()}
    {:else}
      {#key rendered}
        {@render stepFormBody()}
      {/key}
    {/if}
  {/snippet}

  {#if bordered}
    <Card.Root>
      <Card.CardHeader>
        <Card.CardTitle>{steps[form.steps.currentStep]?.title ?? ''}</Card.CardTitle>
        {#if steps[form.steps.currentStep]?.description}
          <Card.CardDescription>{steps[form.steps.currentStep]?.description}</Card.CardDescription>
        {/if}
        <Badge variant="outline" class="w-fit">
          {i18n.t('common.step')} {form.steps.currentStep + 1} / {totalSteps}
        </Badge>
      </Card.CardHeader>
      <Card.CardContent>
        {@render stepContentInner()}
      </Card.CardContent>
    </Card.Root>
  {:else}
    <div class="space-y-4" data-steps-form-borderless="true">
      <div class="space-y-1">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-base font-semibold text-foreground">{steps[form.steps.currentStep]?.title ?? ''}</h3>
          <Badge variant="outline" class="w-fit">
            {i18n.t('common.step')} {form.steps.currentStep + 1} / {totalSteps}
          </Badge>
        </div>
        {#if steps[form.steps.currentStep]?.description}
          <p class="text-xs text-muted-foreground">{steps[form.steps.currentStep]?.description}</p>
        {/if}
      </div>
      {@render stepContentInner()}
    </div>
  {/if}
  {/if}
</div>

<ConfirmDialog open={confirmOpen} message={i18n.t('common.unsavedChanges')}
  onconfirm={confirmLeave} oncancel={cancelLeave} />
