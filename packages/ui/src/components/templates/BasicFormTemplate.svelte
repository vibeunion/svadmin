<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import ProForm from '../pro-form/ProForm.svelte';
  import FieldRenderer from '../FieldRenderer.svelte';
  import ResultTemplate from './ResultTemplate.svelte';
  import { Button } from '../ui/button/index.js';
  import { Label } from '../ui/label/index.js';
  import * as Card from '../ui/card/index.js';
  import { validateTemplateFieldList, validateTemplateFieldSync, type TemplateFieldInput } from './template-form-helpers.js';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    form?: Snippet;
    footer?: Snippet;
    fields?: TemplateFieldInput[];
    values?: Record<string, unknown>;
    onsubmit?: (values: Record<string, unknown>) => void | Promise<void>;
    oncancel?: () => void;
    submitText?: string;
    cancelText?: string;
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
    form,
    footer,
    fields = [],
    values = $bindable<Record<string, unknown>>({}),
    onsubmit,
    oncancel,
    submitText,
    cancelText,
    showResult = false,
    resultTitle,
    resultSubtitle,
    pageId = 'basic-form',
    width = 'narrow',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedSubmitText = $derived(submitText ?? (isZh ? '提交' : 'Submit'));
  const resolvedCancelText = $derived(cancelText ?? (isZh ? '取消' : 'Cancel'));

  let validationError = $state('');
  let fieldErrors = $state<Record<string, string>>({});
  let completedResult = $state(false);
  let formRefApi: import('../pro-form/pro-form-context.svelte.js').ProFormInstance | undefined;

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const syncRes = validateTemplateFieldSync(fields, values, isZh, i18n.t);
    fieldErrors = syncRes.errors;
    validationError = Object.values(syncRes.errors)[0] ?? '';
    if (validationError) return;
    if (syncRes.hasAsyncValidators) {
      const nextErrors = await validateTemplateFieldList(fields, values, isZh, i18n.t);
      fieldErrors = nextErrors;
      validationError = Object.values(nextErrors)[0] ?? '';
      if (validationError) return;
    }
    if (formRefApi && !(await formRefApi.validateAll())) return;
    await onsubmit?.({ ...values });
    if (showResult) completedResult = true;
  }

  function updateField(key: string, nextVal: unknown): void {
    values = { ...values, [key]: nextVal };
    if (fieldErrors[key]) {
      const rest = Object.fromEntries(Object.entries(fieldErrors).filter(([k]) => k !== key));
      fieldErrors = rest;
      if (Object.keys(rest).length === 0) validationError = '';
    }
  }
</script>

{#snippet dataForm()}
  {#if completedResult}
    <ResultTemplate
      status="success"
      title={resultTitle ?? (isZh ? '提交成功' : 'Submitted Successfully')}
      subtitle={resultSubtitle ?? (isZh ? '表单内容已通过校验并完成提交。' : 'Your submission has been validated and saved.')}
      primaryAction={{ label: isZh ? '继续填写' : 'Submit Another', onclick: () => { completedResult = false; } }}
      {...(oncancel ? { secondaryAction: { label: isZh ? '返回' : 'Back', onclick: oncancel } } : {})}
    />
  {:else}
    <Card.Card>
      <Card.CardContent class="p-5">
        <ProForm
          bind:values
          submitter={false}
          formRef={(api) => { formRefApi = api; }}
          class="space-y-4"
        >
          {#if validationError}
            <p class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
              {validationError}
            </p>
          {/if}
          {#each fields as field (field.key)}
            {@const fieldId = `basic-form-${field.key}`}
            {@const err = fieldErrors[field.key]}
            {@const errorId = err ? `${fieldId}-error` : undefined}
            <div class="space-y-1.5" data-svadmin-field-key={field.key}>
              <Label for={fieldId}>
                {field.label}{#if field.required}<span class="ms-1 text-destructive">*</span>{/if}
              </Label>
              <FieldRenderer
                id={fieldId}
                {field}
                value={values[field.key]}
                onchange={(val) => updateField(field.key, val)}
                invalid={Boolean(err)}
                {...(errorId ? { errorId } : {})}
              />
              {#if err}
                <p id={errorId} class="text-xs text-destructive" role="alert">{err}</p>
              {:else if field.description}
                <p class="text-xs text-muted-foreground">{field.description}</p>
              {/if}
            </div>
          {/each}
          <div class="flex items-center justify-end gap-2 pt-2">
            {#if oncancel}
              <Button type="button" variant="outline" onclick={oncancel}>{resolvedCancelText}</Button>
            {/if}
            <Button type="button" onclick={(e) => void handleSubmit(e as unknown as SubmitEvent)}>{resolvedSubmitText}</Button>
          </div>
        </ProForm>
      </Card.CardContent>
    </Card.Card>
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  primary={form ?? dataForm}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '表单' : 'Form'}
/>
