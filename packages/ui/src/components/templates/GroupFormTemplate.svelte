<script module lang="ts">
  import type { TemplateFieldInput } from './template-form-helpers.js';

  export interface FormGroupSection {
    title: string;
    subTitle?: string;
    collapsible?: boolean;
    fields: TemplateFieldInput[];
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import ProForm from '../pro-form/ProForm.svelte';
  import ProFormGroup from '../ProFormGroup.svelte';
  import FieldRenderer from '../FieldRenderer.svelte';
  import ProDescriptions from '../ProDescriptions.svelte';
  import type { DescriptionItem } from '../content/DescriptionList.svelte';
  import ResultTemplate from './ResultTemplate.svelte';
  import { Button } from '../ui/button/index.js';
  import { Label } from '../ui/label/index.js';
  import { toProDescriptionItems, validateTemplateFieldList, validateTemplateFieldSync } from './template-form-helpers.js';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    form?: Snippet;
    summary?: Snippet;
    footer?: Snippet;
    groups?: FormGroupSection[];
    values?: Record<string, unknown>;
    summaryItems?: DescriptionItem[];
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
    summary,
    footer,
    groups = [],
    values = $bindable<Record<string, unknown>>({}),
    summaryItems,
    onsubmit,
    oncancel,
    submitText,
    cancelText,
    showResult = false,
    resultTitle,
    resultSubtitle,
    pageId = 'group-form',
    width = 'default',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedSubmitText = $derived(submitText ?? (isZh ? '提交' : 'Submit'));
  const resolvedCancelText = $derived(cancelText ?? (isZh ? '取消' : 'Cancel'));

  let fieldErrors = $state<Record<string, string>>({});
  let validationAlert = $state('');
  let completedResult = $state(false);

  async function handleFinish(): Promise<void> {
    const allFields = groups.flatMap((g) => g.fields);
    const syncRes = validateTemplateFieldSync(allFields, values, isZh, i18n.t);
    fieldErrors = syncRes.errors;
    validationAlert = Object.values(syncRes.errors)[0] ?? '';
    if (validationAlert) return;
    if (syncRes.hasAsyncValidators) {
      const nextErrors = await validateTemplateFieldList(allFields, values, isZh, i18n.t);
      fieldErrors = nextErrors;
      validationAlert = Object.values(nextErrors)[0] ?? '';
      if (validationAlert) return;
    }
    await onsubmit?.({ ...values });
    if (showResult) completedResult = true;
  }

  function updateField(key: string, nextVal: unknown): void {
    values = { ...values, [key]: nextVal };
    if (fieldErrors[key]) {
      const rest = Object.fromEntries(Object.entries(fieldErrors).filter(([k]) => k !== key));
      fieldErrors = rest;
      if (Object.keys(rest).length === 0) validationAlert = '';
    }
  }

  const hasSummary = $derived(Boolean(summary || summaryItems?.length));
</script>

{#snippet dataForm()}
  {#if completedResult}
    <ResultTemplate
      status="success"
      title={resultTitle ?? (isZh ? '分组配置已提交' : 'Configuration Saved')}
      subtitle={resultSubtitle ?? (isZh ? '所有分组字段校验通过并已保存。' : 'All grouped sections have been validated and submitted.')}
      primaryAction={{ label: isZh ? '继续创建' : 'Create Another', onclick: () => { completedResult = false; } }}
      {...(oncancel ? { secondaryAction: { label: isZh ? '返回' : 'Back', onclick: oncancel } } : {})}
    />
  {:else}
    <ProForm bind:values submitter={false} onFinish={handleFinish} class="space-y-4">
      {#if validationAlert}
        <p class="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
          {validationAlert}
        </p>
      {/if}
      {#each groups as group (group.title)}
        <ProFormGroup title={group.title} subTitle={group.subTitle} collapsible={group.collapsible ?? false}>
          <div class="grid gap-4 md:grid-cols-2">
            {#each group.fields as field (field.key)}
              {@const fieldId = `group-form-${field.key}`}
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
                {/if}
              </div>
            {/each}
          </div>
        </ProFormGroup>
      {/each}
      {#if !footer}
        <div class="flex items-center justify-end gap-2 pt-2">
          {#if oncancel}
            <Button type="button" variant="outline" onclick={oncancel}>{resolvedCancelText}</Button>
          {/if}
          <Button type="submit">{resolvedSubmitText}</Button>
        </div>
      {/if}
    </ProForm>
  {/if}
{/snippet}

{#snippet dataSummary()}
  {#if summaryItems?.length}
    <ProDescriptions
      title={isZh ? '填表说明' : 'Guidance'}
      items={toProDescriptionItems(summaryItems)}
      columns={1}
      bordered
    />
  {/if}
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  primary={form ?? dataForm}
  {...(hasSummary ? { secondary: summary ?? dataSummary } : {})}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '分组表单' : 'Form'}
  secondaryLabel={isZh ? '填表引导' : 'Guidance'}
/>