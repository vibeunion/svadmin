<script lang="ts">
  import { definedOptions, definedReactiveOptions } from '@svadmin/core/options';

  import { fly } from 'svelte/transition';
  import { tick, untrack, type Snippet } from 'svelte';
  import { captureAdminContext, captureAuthSession, deriveValidator, useStepsForm, useResourceContract, getContractFormFields, useCan } from '@svadmin/core';
  import type { FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';

  import { cn } from '../utils.js';
  import { Button } from './ui/button/index.js';
  import * as Card from './ui/card/index.js';
  import { Badge } from './ui/badge/index.js';
  import { Progress } from './ui/progress/index.js';
  import { Save, ArrowLeft, ArrowRight, Check, Loader2 } from '@lucide/svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';
  import { Skeleton } from './ui/skeleton/index.js';
  import type { StepDef } from './steps-form-types.js';
  import { withoutArrayFieldMetadata } from './fields/array-field-metadata.js';

  const i18n = useTranslation();

  interface Props {
    resourceName?: string | undefined;
    id?: string | number | undefined;
    mode?: 'create' | 'edit';
    steps: StepDef[];
    current?: number | undefined;
    initialValues?: Record<string, unknown> | undefined;
    containerStyle?: string | undefined;
    formMapRef?: ((ref: { getValues: () => Record<string, unknown>; setValues: (patch: Record<string, unknown>) => void; reset: () => void; gotoStep: (step: number) => void }) => void) | undefined;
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
  }

  let {
    resourceName,
    id,
    mode = 'create',
    steps,
    current = $bindable<number | undefined>(undefined),
    initialValues = {},
    containerStyle,
    formMapRef,
    stepsRender,
    stepFormRender,
    onFinish,
    onSuccess,
    onStepChange,
    onStepFinish,
    submitter,
  }: Props = $props();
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

  // Default values from field metadata
  function getDefaultForType(field: FieldDefinition): unknown {
    switch (field.type) {
      case 'text': case 'textarea': case 'richtext': case 'image': return '';
      case 'number': return 0;
      case 'boolean': return false;
      case 'tags': case 'images': case 'multiselect': return [];
      case 'select': return field.options?.[0]?.value ?? '';
      case 'json': return {};
      default: return '';
    }
  }

  const defaults = $derived((() => {
    const d: Record<string, unknown> = { ...initialValues };
    for (const f of flatStepsFields) if (d[f.key] === undefined) d[f.key] = f.defaultValue ?? getDefaultForType(f);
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
    reset() { localValues = { ...initialValues }; localErrors = {}; localStep = 0; current = 0; },
    async submit() {
      const allKeys = steps.flatMap((s) => s.fields);
      if (!validateStandaloneKeys(allKeys)) return;
      localSubmitting = true;
      try {
        const ok = await onFinish?.({ ...localValues });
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
      gotoStep: (s) => { form.steps.gotoStep(s); },
    });
  });

  const totalSteps = $derived(form.steps.totalSteps);
  const progressValue = $derived(totalSteps > 0 ? ((form.steps.currentStep + 1) / totalSteps) * 100 : 0);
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
  const focusableFieldSelector = [
    'input:not([type="hidden"])', 'textarea', 'select', 'button', '[tabindex]',
  ].join(', ');
  function insideDisabledFieldset(candidate: HTMLElement): boolean {
    for (let parent = candidate.parentElement; parent; parent = parent.parentElement) {
      if (!(parent instanceof HTMLFieldSetElement) || !parent.disabled) continue;
      const legend = Array.from(parent.children).find(child => child instanceof HTMLLegendElement);
      if (!legend?.contains(candidate)) return true;
    }
    return false;
  }
  function focusFirstActionableControl(field: HTMLElement): boolean {
    for (const candidate of field.querySelectorAll<HTMLElement>(focusableFieldSelector)) {
      if (candidate.matches(':disabled, [disabled], input[type="hidden"]')) continue;
      if (candidate.closest('[hidden], [inert], [aria-disabled="true"]')) continue;
      if (insideDisabledFieldset(candidate)) continue;
      candidate.focus();
      if (document.activeElement === candidate) return true;
    }
    return false;
  }
  async function focusInvalid(origin: typeof scope) {
    await tick();
    if (!mounted || scope !== origin || !origin.session.isCurrent() || !element?.isConnected) return;
    // 嵌套数组的子字段键不属于当前步骤的顶层错误。
    for (const field of element.querySelectorAll<HTMLElement>(':scope > [data-svadmin-field]')) {
      const key = field.getAttribute('data-svadmin-field-key');
      if (key && form.errors[key] && focusFirstActionableControl(field)) return;
    }
  }
  const changeStep = $derived.by(() => {
    const origin = rendered;
    return (step: number) => () => {
      if (!currentRendered(origin) || !allowed || form.submitting) return;
      submitError = null;
      if (!form.steps.gotoStep(step)) void focusInvalid(origin.scope);
      else onStepChange?.(step);
    };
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

<div class="space-y-6" style={containerStyle} data-svadmin-component="StepsForm">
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
  {#if stepsRender}
    {@render stepsRender({ steps, current: form.steps.currentStep, goto: (idx) => { changeStep(idx)(); } })}
  {:else}
  <div class="space-y-3">
    <div class="flex items-center justify-between text-sm">
      {#each steps as step, i (i)}
        <Button
          variant="ghost"
          type="button"
          class="flex items-center gap-2 transition-colors h-auto py-1 px-2 {i === form.steps.currentStep ? 'text-primary font-semibold' : 'text-muted-foreground'}"
          aria-current={i === form.steps.currentStep ? 'step' : undefined}
          disabled={form.submitting || !!submission}
          onclick={changeStep(i)}
        >
          <span
            class={cn("flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium transition-all duration-200", i === form.steps.currentStep && "ring-4 ring-primary/20")}
            class:bg-primary={i <= form.steps.currentStep}
            class:text-primary-foreground={i <= form.steps.currentStep}
            class:bg-muted={i > form.steps.currentStep}
            class:text-muted-foreground={i > form.steps.currentStep}

          >
            {#if i < form.steps.currentStep}
              <Check class="h-3.5 w-3.5" />
            {:else}
              {i + 1}
            {/if}
          </span>
          <span class="hidden sm:inline">{step.title}</span>
        </Button>
        {#if i < steps.length - 1}
          <div class="flex-1 mx-2 h-px bg-border transition-colors duration-300" class:bg-primary={i < form.steps.currentStep}></div>
        {/if}
      {/each}
    </div>
    <Progress value={progressValue} class="h-1.5" />
  </div>
  {/if}

  <!-- Step content -->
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
      {#key rendered}
        <form bind:this={element} class="space-y-5" novalidate onsubmit={submitEvent} in:fly={{ x: 30, duration: 250 }}>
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

        {#if submitter === false}
          <!-- submitter suppressed by caller -->
        {:else if submitter}
          {@render submitter({
            step: form.steps.currentStep,
            total: totalSteps,
            prev: back,
            next: () => void handleSubmit(),
            submit: () => void handleSubmit(),
            submitting: form.submitting || !!submission,
          })}
        {:else}
        <div class="flex items-center justify-between pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={form.submitting || !!submission}
            onclick={back}
          >
            <ArrowLeft class="h-4 w-4" data-icon="inline-start" />
            {form.steps.currentStep === 0 ? i18n.t('common.cancel') : i18n.t('common.back')}
          </Button>

          <Button type="submit" disabled={form.submitting || !!submission}>
            {#if form.submitting}
              <Loader2 class="h-4 w-4 animate-spin" data-icon="inline-start" />
            {:else if isLastStep}
              <Save class="h-4 w-4" data-icon="inline-start" />
            {:else}
              <ArrowRight class="h-4 w-4" data-icon="inline-start" />
            {/if}
            {isLastStep ? i18n.t('common.save') : i18n.t('common.next')}
          </Button>
        </div>
        {/if}
      </form>
      {/key}
    </Card.CardContent>
  </Card.Root>
  {/if}
</div>

<ConfirmDialog open={confirmOpen} message={i18n.t('common.unsavedChanges')}
  onconfirm={confirmLeave} oncancel={cancelLeave} />
