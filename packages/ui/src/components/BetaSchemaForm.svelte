<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import JsonSchemaForm from './JsonSchemaForm.svelte';
  import type { BetaSchemaColumn, BetaSchemaStepConfig } from './beta-schema-columns.js';
  import type { SchemaStepRenderItem } from './pro-form/SchemaStepsBar.svelte';
  import type { ProFormColProps, ProFormRowProps } from './auto-form-pro-utils.js';
  import type { SchemaFormLayoutType } from './auto-form-values.js';
  import type { SchemaFormIssue } from './enterprise/json-schema-form.js';
  import type { ProFormInstance, ProFormSubmitterConfig } from './pro-form/pro-form-context.svelte.js';
  import type { SyncToUrlConfig } from './pro-form/schema-form-runtime-helpers.js';

  export interface BetaSchemaFormProps {
    columns: readonly BetaSchemaColumn[] | readonly (readonly BetaSchemaColumn[])[];
    layoutType?: SchemaFormLayoutType | undefined;
    steps?: readonly BetaSchemaStepConfig[] | undefined;
    current?: number | undefined;
    onStepChange?: ((step: number) => void) | undefined;
    stepsRender?: Snippet<[{ steps: SchemaStepRenderItem[]; current: number; goto: (index: number) => void }]> | undefined;
    shouldUpdate?: boolean | ((newValues: Record<string, unknown>, oldValues: Record<string, unknown>) => boolean) | undefined;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    grid?: boolean | undefined;
    initialValues?: Record<string, unknown> | undefined;
    value?: Record<string, unknown> | undefined;
    values?: Record<string, unknown> | undefined;
    onFinish?: ((data: Record<string, unknown>) => unknown) | undefined;
    onsubmit?: ((data: Record<string, unknown>) => unknown) | undefined;
    params?: Record<string, unknown> | undefined;
    request?: ((params?: Record<string, unknown>) => Promise<Record<string, unknown>>) | undefined;
    onRequestError?: ((error: unknown) => void) | undefined;
    formRef?: ((form: ProFormInstance) => void) | undefined;
    omitNil?: boolean | undefined;
    syncToUrl?: SyncToUrlConfig | undefined;
    syncToUrlAsImportant?: boolean | undefined;
    extraUrlParams?: Record<string, unknown> | undefined;
    onValuesChange?: ((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void) | undefined;
    onReset?: (() => void) | undefined;
    onvalidationerror?: ((issues: SchemaFormIssue[]) => void) | undefined;
    submitText?: string | undefined;
    submitter?: ProFormSubmitterConfig | false | undefined;
    title?: string | undefined;
    open?: boolean | undefined;
    triggerText?: string | undefined;
    trigger?: Snippet<[{ open: () => void }]> | undefined;
    onopenchange?: ((open: boolean) => void) | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
    labelWidth?: number | string | undefined;
    labelAlign?: 'left' | 'right' | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    validateTrigger?: 'change' | 'blur' | 'submit' | ReadonlyArray<'change' | 'blur' | 'submit'> | undefined;
    autoFocusFirstInput?: boolean | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    locale?: string | undefined;
    cols?: 1 | 2 | 3 | 4 | undefined;
    defaultCollapsed?: boolean | undefined;
    collapsed?: boolean | undefined;
    defaultColsNumber?: number | undefined;
    optionRender?: false | Snippet | undefined;
    scrollToFirstError?: boolean | undefined;
    idPrefix?: string | undefined;
    class?: string | undefined;
  }

  let {
    columns,
    layoutType = 'Form',
    steps,
    current = $bindable<number | undefined>(undefined),
    onStepChange,
    stepsRender,
    shouldUpdate = true,
    rowProps,
    colProps,
    grid = false,
    initialValues,
    value = $bindable<Record<string, unknown>>({}),
    values = $bindable<Record<string, unknown> | undefined>(undefined),
    onFinish,
    onsubmit,
    params,
    request,
    onRequestError,
    formRef,
    omitNil = false,
    syncToUrl = false,
    syncToUrlAsImportant = false,
    extraUrlParams,
    onValuesChange,
    onReset,
    onvalidationerror,
    submitText,
    submitter,
    title,
    open = $bindable(false),
    triggerText,
    trigger,
    onopenchange,
    layout = 'vertical',
    labelWidth,
    labelAlign = 'left',
    labelCol,
    wrapperCol,
    size = 'default',
    validateTrigger = 'submit',
    autoFocusFirstInput = false,
    disabled = false,
    readonly = false,
    locale,
    cols = 3,
    defaultCollapsed = true,
    collapsed = $bindable(),
    defaultColsNumber,
    optionRender,
    scrollToFirstError = true,
    idPrefix,
    class: className = '',
  }: BetaSchemaFormProps = $props();

  let seeded = false;
  $effect.pre(() => {
    if (!seeded) {
      seeded = true;
      const base = { ...(initialValues ?? {}), ...(values ?? {}), ...value };
      value = base;
      if (values !== undefined) values = base;
    }
  });

  $effect(() => {
    if (values !== undefined) {
      untrack(() => {
        if (values !== value) values = value;
      });
    }
  });

  const resolvedSubmitText = $derived(
    submitText
    ?? (typeof submitter === 'object' ? submitter.searchConfig?.submitText : undefined)
    ?? 'Submit',
  );
  const resolvedSubmitHandler = $derived(onFinish ?? onsubmit);
</script>

<div data-svadmin-component="BetaSchemaForm" data-layout-type={layoutType}>
  <JsonSchemaForm
    {columns}
    bind:value
    layoutType={layoutType}
    bind:current
    {shouldUpdate}
    {grid}
    onsubmit={resolvedSubmitHandler}
    submitText={resolvedSubmitText}
    bind:open
    {layout}
    {disabled}
    {readonly}
    {cols}
    {defaultCollapsed}
    bind:collapsed
    {scrollToFirstError}
    {omitNil}
    {syncToUrl}
    {syncToUrlAsImportant}
    {size}
    {validateTrigger}
    {autoFocusFirstInput}
    {...definedOptions({
      extraUrlParams,
      steps,
      onStepChange,
      stepsRender,
      rowProps,
      colProps,
      labelCol,
      wrapperCol,
      onValuesChange,
      onReset,
      onvalidationerror,
      params,
      request,
      onRequestError,
      formRef,
      submitter,
      title,
      triggerText,
      trigger,
      onopenchange,
      labelWidth,
      labelAlign,
      locale,
      defaultColsNumber,
      optionRender,
      idPrefix,
    })}
    class={className}
  />
</div>
