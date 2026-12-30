<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import MilvusKnowhereDiskannSegmentCompactionPolicyInput, {
    DEFAULT_MILVUS_KNOWHERE_DISKANN_SEGMENT_COMPACTION_PRESETS,
    inspectMilvusKnowhereDiskannSegmentCompactionPolicySpec,
    type MilvusKnowhereDiskannInspectResult,
    type MilvusKnowhereDiskannPresetOption,
  } from '../MilvusKnowhereDiskannSegmentCompactionPolicyInput.svelte';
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

  export interface ProFormMilvusKnowhereDiskannSegmentCompactionPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly MilvusKnowhereDiskannPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowL0DeleteBacklogOomOrUnisolatedPartitionScanRisk?: boolean | undefined;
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
      | ((spec: string, analysis: MilvusKnowhereDiskannInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'collectionIndexProfile=milvus-rag-embeddings-prod; knowhereIndexType=diskann; maxSegmentSizeMb=1024; searchListSize=128; mmapEnabled=true; compactionL0TriggerCount=8; enforcePartitionKeyIsolation=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_MILVUS_KNOWHERE_DISKANN_SEGMENT_COMPACTION_PRESETS,
    placeholder,
    disallowL0DeleteBacklogOomOrUnisolatedPartitionScanRisk = false,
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
  }: ProFormMilvusKnowhereDiskannSegmentCompactionPolicyProps = $props();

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

  const builtinPolicyRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectMilvusKnowhereDiskannSegmentCompactionPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowL0DeleteBacklogOomOrUnisolatedPartitionScanRisk && res.posture === 'l0-delete-backlog-oom-or-unisolated-partition-scan-risk') {
        return 'Milvus policy rejects L0 delete-backlog QueryNode OOM or unisolated multi-tenant partition scan risk.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: MilvusKnowhereDiskannInspectResult): void {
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
    <MilvusKnowhereDiskannSegmentCompactionPolicyInput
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
