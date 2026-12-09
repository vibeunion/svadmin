<script module lang="ts">
  import type { Component } from 'svelte';
  import type { FormRule } from '../form-context.svelte.js';

  export interface FormStep {
    title: string;
    description?: string;
    icon?: Component;
  }

  export interface StepTemplateField {
    key: string;
    label: string;
    type?: 'text' | 'email' | 'number' | 'textarea' | 'select';
    placeholder?: string;
    required?: boolean;
    rules?: readonly FormRule[] | undefined;
    min?: number | undefined;
    max?: number | undefined;
    pattern?: RegExp | undefined;
    options?: Array<{ label: string; value: string }>;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import ContentPageShell from '../content/ContentPageShell.svelte';
  import ContentPageHeader from '../content/ContentPageHeader.svelte';
  import StepsForm from '../StepsForm.svelte';
  import StepsFormStepForm from '../pro-form/StepsFormStepForm.svelte';
  import FieldRenderer from '../FieldRenderer.svelte';
  import ResultTemplate from './ResultTemplate.svelte';
  import { Button } from '../ui/button/index.js';
  import { Label } from '../ui/label/index.js';
  import { ChevronLeft, ChevronRight, Loader2 } from '@lucide/svelte';
  import { validateTemplateFieldList, validateTemplateFieldSync, type TemplateFieldInput } from './template-form-helpers.js';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    steps: FormStep[];
    currentStep?: number;
    children?: Snippet;
    stepContent?: Snippet<[number]>;
    stepFields?: StepTemplateField[][];
    values?: Record<string, unknown>;
    onstepchange?: (newStep: number, prevStep: number) => boolean | Promise<boolean> | undefined;
    onfinish?: () => void | Promise<void>;
    oncancel?: () => void;
    submitText?: string;
    nextText?: string;
    prevText?: string;
    isSubmitting?: boolean;
    showResult?: boolean;
    resultTitle?: string;
    resultSubtitle?: string;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    steps,
    currentStep = $bindable(0),
    children,
    stepContent,
    stepFields,
    values = $bindable<Record<string, unknown>>({}),
    onstepchange,
    onfinish,
    oncancel,
    submitText,
    nextText,
    prevText,
    isSubmitting = false,
    showResult = false,
    resultTitle,
    resultSubtitle,
    pageId = 'step-form',
    width = 'default',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedSubmitText = $derived(submitText ?? (isZh ? '提交' : 'Submit'));
  const resolvedNextText = $derived(nextText ?? (isZh ? '下一步' : 'Next step'));
  const resolvedPrevText = $derived(prevText ?? (isZh ? '上一步' : 'Previous step'));
  const resolvedCancelText = $derived(i18n.t('common.cancel'));

  let stepFieldErrors = $state<Record<string, string>>({});
  let stepAlertError = $state('');
  let completedResult = $state(false);
  let formMapApi = $state<{
    getValues: () => Record<string, unknown>;
    setValues: (patch: Record<string, unknown>) => void;
    reset: () => void;
    gotoStep: (step: number) => Promise<boolean>;
  } | undefined>(undefined);

  const useDeclarativeStepBlocks = $derived(Boolean(stepContent || (stepFields && !children)));
  const flatStepsProp = $derived(
    useDeclarativeStepBlocks
      ? undefined
      : steps.map((s) => ({
          title: s.title,
          ...(s.description ? { description: s.description } : {}),
          fields: [] as string[],
        })),
  );

  function toFieldDefinition(field: StepTemplateField): TemplateFieldInput {
    return {
      key: field.key,
      label: field.label,
      type: field.type ?? 'text',
      ...(field.placeholder ? { placeholder: field.placeholder } : {}),
      ...(field.required ? { required: field.required } : {}),
      ...(field.rules ? { rules: field.rules } : {}),
      ...(field.min !== undefined ? { min: field.min } : {}),
      ...(field.max !== undefined ? { max: field.max } : {}),
      ...(field.pattern ? { pattern: field.pattern } : {}),
      ...(field.options ? { options: field.options } : {}),
    };
  }

  async function validateStep(stepIndex: number): Promise<boolean> {
    const fields = stepFields?.[stepIndex] ?? [];
    if (fields.length === 0) return true;
    const mapped = fields.map(toFieldDefinition);
    const syncRes = validateTemplateFieldSync(mapped, values, isZh, i18n.t);
    stepFieldErrors = syncRes.errors;
    stepAlertError = Object.values(syncRes.errors)[0] ?? '';
    if (stepAlertError) return false;
    if (syncRes.hasAsyncValidators) {
      const nextErrors = await validateTemplateFieldList(mapped, values, isZh, i18n.t);
      stepFieldErrors = nextErrors;
      stepAlertError = Object.values(nextErrors)[0] ?? '';
      return stepAlertError === '';
    }
    return true;
  }

  async function handleStepFinish(stepIndex: number): Promise<boolean> {
    if (stepFields && !stepContent && !children) {
      if (!(await validateStep(stepIndex))) return false;
    } else {
      stepFieldErrors = {};
      stepAlertError = '';
    }
    if (onstepchange && stepIndex < steps.length - 1) {
      const res = await onstepchange(stepIndex + 1, stepIndex);
      if (res === false) return false;
    }
    return true;
  }

  async function handleFinish(): Promise<boolean> {
    if (stepFields && !stepContent && !children) {
      if (!(await validateStep(currentStep))) return false;
    }
    await onfinish?.();
    if (showResult) completedResult = true;
    return true;
  }

  function updateStepField(key: string, nextVal: unknown): void {
    values = { ...values, [key]: nextVal };
    formMapApi?.setValues({ [key]: nextVal });
    if (stepFieldErrors[key]) {
      const rest = Object.fromEntries(Object.entries(stepFieldErrors).filter(([k]) => k !== key));
      stepFieldErrors = rest;
      if (Object.keys(rest).length === 0) stepAlertError = '';
    }
  }
</script>

{#snippet dataStepContent(stepIndex: number)}
  {@const fields = stepFields?.[stepIndex] ?? []}
  <div class="space-y-4">
    {#if stepAlertError}
      <p class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
        {stepAlertError}
      </p>
    {/if}
    {#each fields as field (field.key)}
      {@const fieldId = `step-${stepIndex}-${field.key}`}
      {@const err = stepFieldErrors[field.key]}
      {@const errorId = err ? `${fieldId}-error` : undefined}
      <div class="space-y-1.5">
        <Label for={fieldId}>
          {field.label}{#if field.required}<span class="ms-1 text-destructive">*</span>{/if}
        </Label>
        <FieldRenderer
          id={fieldId}
          field={toFieldDefinition(field)}
          value={values[field.key]}
          onchange={(val) => updateStepField(field.key, val)}
          invalid={Boolean(err)}
          {...(errorId ? { errorId } : {})}
        />
        {#if err}
          <p id={errorId} class="text-xs text-destructive" role="alert">{err}</p>
        {/if}
      </div>
    {/each}
  </div>
{/snippet}

<ContentPageShell {pageId} {width}>
  <ContentPageHeader {title} {...(description ? { description } : {})} {...(actions ? { actions } : {})} />
  {#if completedResult}
    <ResultTemplate
      status="success"
      title={resultTitle ?? (isZh ? '流程已提交' : 'Workflow Completed')}
      subtitle={resultSubtitle ?? (isZh ? '分步向导配置已校验并提交成功。' : 'All wizard steps have been validated and submitted.')}
      primaryAction={{ label: isZh ? '重新配置' : 'Start Another', onclick: () => { currentStep = 0; completedResult = false; } }}
      {...(oncancel ? { secondaryAction: { label: isZh ? '返回' : 'Back', onclick: oncancel } } : {})}
    />
  {:else}
    <StepsForm
      steps={flatStepsProp}
      bind:current={currentStep}
      initialValues={values}
      formMapRef={(api) => { formMapApi = api; }}
      onStepFinish={(idx) => handleStepFinish(idx)}
      onStepChange={(next) => {
        if (next !== currentStep) {
          const prev = currentStep;
          currentStep = next;
          if (next < prev) {
            stepFieldErrors = {};
            stepAlertError = '';
            void onstepchange?.(next, prev);
          }
        }
      }}
      onFinish={handleFinish}
    >
      {#if useDeclarativeStepBlocks}
        {#each steps as step, stepIndex (stepIndex)}
          <StepsFormStepForm name={`step-${stepIndex}`} title={step.title} description={step.description}>
            {#if stepContent}
              {@render stepContent(stepIndex)}
            {:else if stepFields}
              {@render dataStepContent(stepIndex)}
            {/if}
          </StepsFormStepForm>
        {/each}
      {:else if children}
        {@render children()}
      {/if}
      {#snippet submitter({ step, total, prev, next, submitting })}
        <div class="flex items-center justify-between pt-4 border-t border-border/60">
          <div>
            {#if oncancel}
              <Button variant="ghost" size="sm" type="button" onclick={oncancel} disabled={isSubmitting || submitting}>
                {resolvedCancelText}
              </Button>
            {/if}
          </div>
          <div class="flex items-center gap-2">
            {#if step > 0}
              <Button variant="outline" size="sm" type="button" onclick={prev} disabled={isSubmitting || submitting} class="gap-1">
                <ChevronLeft class="h-4 w-4" />
                {resolvedPrevText}
              </Button>
            {/if}
            <Button size="sm" type="button" onclick={next} disabled={isSubmitting || submitting} class="gap-1 min-w-24">
              {#if isSubmitting || submitting}
                <Loader2 class="h-4 w-4 animate-spin" />
              {:else if step >= total - 1}
                {resolvedSubmitText}
              {:else}
                {resolvedNextText}
                <ChevronRight class="h-4 w-4" />
              {/if}
            </Button>
          </div>
        </div>
      {/snippet}
    </StepsForm>
  {/if}
</ContentPageShell>
