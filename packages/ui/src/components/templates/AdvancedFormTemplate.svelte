<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import ProForm from '../pro-form/ProForm.svelte';
  import ProFormGroup from '../ProFormGroup.svelte';
  import FieldRenderer from '../FieldRenderer.svelte';
  import FooterToolbar, { type FooterToolbarErrorItem } from '../FooterToolbar.svelte';
  import ProDescriptions from '../ProDescriptions.svelte';
  import type { DescriptionItem } from '../content/DescriptionList.svelte';
  import AuditTimeline, { type TimelineItem } from '../content/AuditTimeline.svelte';
  import ResultTemplate from './ResultTemplate.svelte';
  import * as Card from '../ui/card/index.js';
  import { Button } from '../ui/button/index.js';
  import { Label } from '../ui/label/index.js';
  import type { FormGroupSection } from './GroupFormTemplate.svelte';
  import { toProDescriptionItems, validateTemplateFieldList, validateTemplateFieldSync } from './template-form-helpers.js';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    form?: Snippet;
    summary?: Snippet;
    activity?: Snippet;
    footer?: Snippet;
    groups?: FormGroupSection[];
    values?: Record<string, unknown>;
    summaryItems?: DescriptionItem[];
    activityItems?: TimelineItem[];
    onsubmit?: (values: Record<string, unknown>) => void | Promise<void>;
    submitText?: string;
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
    activity,
    footer,
    groups = [],
    values = $bindable<Record<string, unknown>>({}),
    summaryItems,
    activityItems,
    onsubmit,
    submitText,
    showResult = false,
    resultTitle,
    resultSubtitle,
    pageId = 'advanced-form',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));
  const resolvedSubmitText = $derived(submitText ?? (isZh ? '提交保存' : 'Submit'));
  const hasSecondary = $derived(Boolean(summary || activity || summaryItems?.length || activityItems?.length));

  let errors = $state<FooterToolbarErrorItem[]>([]);
  let completedResult = $state(false);

  async function handleDataSubmit(): Promise<void> {
    const allFields = groups.flatMap((g) => g.fields);
    const syncRes = validateTemplateFieldSync(allFields, values, isZh, i18n.t);
    let errMap = syncRes.errors;
    if (Object.keys(errMap).length === 0 && syncRes.hasAsyncValidators) {
      errMap = await validateTemplateFieldList(allFields, values, isZh, i18n.t);
    }
    errors = allFields
      .filter((f) => Boolean(errMap[f.key]))
      .map((f) => ({
        field: f.key,
        label: f.label,
        message: errMap[f.key] ?? '',
      }));
    if (errors.length > 0) return;
    await onsubmit?.({ ...values });
    if (showResult) completedResult = true;
  }

  function updateField(key: string, nextVal: unknown): void {
    values = { ...values, [key]: nextVal };
    if (errors.some((e) => e.field === key)) {
      errors = errors.filter((e) => e.field !== key);
    }
  }
</script>

{#snippet dataForm()}
  {#if completedResult}
    <ResultTemplate
      status="success"
      title={resultTitle ?? (isZh ? '高级表单已提交' : 'Submission Completed')}
      subtitle={resultSubtitle ?? (isZh ? '多分组及关联数据校验通过，已成功提交。' : 'All advanced form groups have been validated and saved.')}
      primaryAction={{ label: isZh ? '继续编辑' : 'Edit Again', onclick: () => { completedResult = false; } }}
    />
  {:else}
    <ProForm bind:values submitter={false} onFinish={handleDataSubmit} class="space-y-4">
      {#each groups as group (group.title)}
        <ProFormGroup title={group.title} subTitle={group.subTitle} collapsible={group.collapsible ?? true}>
          <div class="grid gap-4 md:grid-cols-2">
            {#each group.fields as field (field.key)}
              {@const fieldId = `adv-form-${field.key}`}
              {@const errItem = errors.find((e) => e.field === field.key)}
              <div class="space-y-1.5" data-svadmin-field-key={field.key}>
                <Label for={fieldId}>
                  {field.label}{#if field.required}<span class="ms-1 text-destructive">*</span>{/if}
                </Label>
                <FieldRenderer
                  id={fieldId}
                  {field}
                  value={values[field.key]}
                  onchange={(val) => updateField(field.key, val)}
                  invalid={Boolean(errItem)}
                />
                {#if errItem}
                  <p class="text-xs text-destructive" role="alert">{errItem.message}</p>
                {/if}
              </div>
            {/each}
          </div>
        </ProFormGroup>
      {/each}
    </ProForm>
  {/if}
{/snippet}

{#snippet dataFooter()}
  {#if !completedResult}
    <div class="w-full">
      <FooterToolbar fixed={false} {errors}>
        <Button size="sm" onclick={handleDataSubmit}>{resolvedSubmitText}</Button>
      </FooterToolbar>
    </div>
  {/if}
{/snippet}

{#snippet secondaryContent()}
  <div class="svadmin-template-stack">
    {#if summary}
      {@render summary()}
    {:else if summaryItems?.length}
      <ProDescriptions items={toProDescriptionItems(summaryItems)} columns={1} bordered />
    {/if}
    {#if activity}
      {@render activity()}
    {:else if activityItems?.length}
      <Card.Card>
        <Card.CardContent class="p-4">
          <AuditTimeline items={activityItems} />
        </Card.CardContent>
      </Card.Card>
    {/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  primary={form ?? dataForm}
  {...(hasSecondary ? { secondary: secondaryContent } : {})}
  {...(footer ? { footer } : groups.length > 0 ? { footer: dataFooter } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '高级表单' : 'Form'}
  secondaryLabel={isZh ? '摘要信息' : 'Summary'}
/>

<style>
  .svadmin-template-stack { display: grid; gap: var(--svadmin-space-4); min-width: 0; }
</style>