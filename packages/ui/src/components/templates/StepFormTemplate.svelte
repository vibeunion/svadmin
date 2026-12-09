<script module lang="ts">
  import type { FormRule } from '../form-context.svelte.js';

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
  import StepForm, { type FormStep } from '../StepForm.svelte';
  import FieldRenderer from '../FieldRenderer.svelte';
  import ResultTemplate from './ResultTemplate.svelte';
  import { Label } from '../ui/label/index.js';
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

  let stepFieldErrors = $state<Record<string, string>>({});
  let stepAlertError = $state('');
  let completedResult = $state(false);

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

  async function handleStepChange(newStep: number, prevStep: number): Promise<boolean> {
    if (newStep > prevStep && stepFields && !stepContent && !children) {
      if (!(await validateStep(prevStep))) return false;
    } else {
      stepFieldErrors = {};
      stepAlertError = '';
    }
    if (onstepchange) {
      const res = await onstepchange(newStep, prevStep);
      if (res === false) return false;
    }
    return true;
  }

  async function handleFinish(): Promise<void> {
    if (stepFields && !stepContent && !children) {
      if (!(await validateStep(currentStep))) return;
    }
    await onfinish?.();
    if (showResult) completedResult = true;
  }

  function updateStepField(key: string, nextVal: unknown): void {
    values = { ...values, [key]: nextVal };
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
    <StepForm
      {steps}
      bind:currentStep
      {...(stepContent ? { stepContent } : stepFields && !children ? { stepContent: dataStepContent } : {})}
      onstepchange={handleStepChange}
      onfinish={handleFinish}
      {...(oncancel ? { oncancel } : {})}
      submitText={resolvedSubmitText}
      nextText={resolvedNextText}
      prevText={resolvedPrevText}
      {isSubmitting}
    >
      {#if children}{@render children()}{/if}
    </StepForm>
  {/if}
</ContentPageShell>
