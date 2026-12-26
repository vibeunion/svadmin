<script lang="ts">
  import { untrack } from 'svelte';
  import GraphqlSelectionSetInput, {
    DEFAULT_GRAPHQL_SELECTION_SET_PRESETS,
    type GraphqlSelectionSetParseResult,
    type GraphqlSelectionSetPresetOption,
  } from '../GraphqlSelectionSetInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormGraphqlSelectionSetProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly GraphqlSelectionSetPresetOption[] | undefined;
    placeholder?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((query: string, analysis: GraphqlSelectionSetParseResult) => void)
      | undefined;
  }

  const DEFAULT_QUERY =
    'query GetTenantInvoice($id: ID!) { invoice(id: $id) { id totalMinor status } }';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_QUERY),
    presets = DEFAULT_GRAPHQL_SELECTION_SET_PRESETS,
    placeholder,
    required,
    rules,
    readonly = false,
    disabled = false,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    fieldProps,
    onchange,
  }: ProFormGraphqlSelectionSetProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentQuery = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_QUERY;
    })(),
  );

  function handleQueryChange(
    nextQuery: string,
    analysis: GraphqlSelectionSetParseResult,
  ): void {
    value = nextQuery;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextQuery);
    onchange?.(nextQuery, analysis);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {fieldProps}
  value={currentQuery}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <GraphqlSelectionSetInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentQuery}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'GraphQL selection-set operation'}
      onchange={handleQueryChange}
    />
  {/snippet}
</ProFormFieldShell>
