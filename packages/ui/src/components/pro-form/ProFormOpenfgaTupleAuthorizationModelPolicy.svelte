<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import OpenfgaTupleAuthorizationModelPolicyInput, {
    DEFAULT_OPENFGA_TUPLE_AUTHORIZATION_MODEL_PRESETS,
    inspectOpenfgaTupleAuthorizationModelPolicySpec,
    type OpenfgaTupleAuthorizationModelInspectResult,
    type OpenfgaTupleAuthorizationModelPresetOption,
  } from '../OpenfgaTupleAuthorizationModelPolicyInput.svelte';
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

  export interface ProFormOpenfgaTupleAuthorizationModelPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpenfgaTupleAuthorizationModelPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowGraphAmplificationOrUnpinnedModel?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((openfgaSpec: string, analysis: OpenfgaTupleAuthorizationModelInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'storeModelId=fga-ledger-prod/01HV8Z9K4M; resolveNodeLimit=25; resolveNodeBreadthLimit=100; listObjectsDeadlineMs=1500; changelogCacheTtlSec=10; schemaVersion11Pinned=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_OPENFGA_TUPLE_AUTHORIZATION_MODEL_PRESETS,
    placeholder,
    disallowGraphAmplificationOrUnpinnedModel = false,
    required,
    rules,
    readonly = false,
    disabled = false,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormOpenfgaTupleAuthorizationModelPolicyProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentSpec = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_SPEC;
    })(),
  );

  const builtinOpenfgaRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectOpenfgaTupleAuthorizationModelPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid OpenFGA tuple authorization model policy spec.';
      }
      if (
        disallowGraphAmplificationOrUnpinnedModel &&
        res.posture === 'graph-cycle-amplification-or-unpinned-model-risk'
      ) {
        return 'OpenFGA policy rejects unpinned authorization models, /latest model refs, >40 graph depth, >200 breadth fanout, or >120s changelog cache TTL.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinOpenfgaRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: OpenfgaTupleAuthorizationModelInspectResult,
  ): void {
    value = nextSpec;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextSpec);
    onchange?.(nextSpec, analysis);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  rules={mergedRules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={currentSpec}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <OpenfgaTupleAuthorizationModelPolicyInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentSpec}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleSpecChange}
    />
  {/snippet}
</ProFormFieldShell>
