<script module lang="ts">
  export interface StepTemplateField {
    key: string;
    label: string;
    type?: 'text' | 'email' | 'number' | 'textarea' | 'select';
    placeholder?: string;
    required?: boolean;
    options?: Array<{ label: string; value: string }>;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import ContentPageShell from '../content/ContentPageShell.svelte';
  import ContentPageHeader from '../content/ContentPageHeader.svelte';
  import StepForm, { type FormStep } from '../StepForm.svelte';
  import { Input } from '../ui/input/index.js';
  import { Label } from '../ui/label/index.js';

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
    submitText = 'Submit',
    nextText = 'Next step',
    prevText = 'Previous step',
    isSubmitting = false,
    pageId = 'step-form',
    width = 'default',
  }: Props = $props();
</script>

{#snippet dataStepContent(stepIndex: number)}
  {@const fields = stepFields?.[stepIndex] ?? []}
  <div class="space-y-4">
    {#each fields as field (field.key)}
      {@const fieldId = `step-${stepIndex}-${field.key}`}
      <div class="space-y-1.5">
        <Label for={fieldId}>{field.label}</Label>
        {#if field.type === 'textarea'}
          <textarea
            id={fieldId}
            placeholder={field.placeholder ?? ''}
            class="flex min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            value={String(values[field.key] ?? '')}
            oninput={(e) => { values = { ...values, [field.key]: (e.target as HTMLTextAreaElement).value }; }}
          ></textarea>
        {:else if field.type === 'select' && field.options?.length}
          <select
            id={fieldId}
            class="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
            value={String(values[field.key] ?? '')}
            onchange={(e) => { values = { ...values, [field.key]: (e.target as HTMLSelectElement).value }; }}
          >
            <option value="">Select…</option>
            {#each field.options as opt (opt.value)}
              <option value={opt.value}>{opt.label}</option>
            {/each}
          </select>
        {:else if field.type === 'number'}
          <Input
            id={fieldId}
            type="number"
            placeholder={field.placeholder ?? ''}
            value={typeof values[field.key] === 'number' ? (values[field.key] as number) : values[field.key] ? Number(values[field.key]) : undefined}
            oninput={(e) => { values = { ...values, [field.key]: Number((e.target as HTMLInputElement).value) }; }}
          />
        {:else if field.type === 'email'}
          <Input
            id={fieldId}
            type="email"
            placeholder={field.placeholder ?? ''}
            value={String(values[field.key] ?? '')}
            oninput={(e) => { values = { ...values, [field.key]: (e.target as HTMLInputElement).value }; }}
          />
        {:else}
          <Input
            id={fieldId}
            type="text"
            placeholder={field.placeholder ?? ''}
            value={String(values[field.key] ?? '')}
            oninput={(e) => { values = { ...values, [field.key]: (e.target as HTMLInputElement).value }; }}
          />
        {/if}
      </div>
    {/each}
  </div>
{/snippet}

<ContentPageShell {pageId} {width}>
  <ContentPageHeader {title} {...(description ? { description } : {})} {...(actions ? { actions } : {})} />
  <StepForm
    {steps}
    bind:currentStep
    {...(stepContent ? { stepContent } : stepFields && !children ? { stepContent: dataStepContent } : {})}
    {...(onstepchange ? { onstepchange } : {})}
    {...(onfinish ? { onfinish } : {})}
    {...(oncancel ? { oncancel } : {})}
    {submitText}
    {nextText}
    {prevText}
    {isSubmitting}
  >
    {#if children}{@render children()}{/if}
  </StepForm>
</ContentPageShell>
