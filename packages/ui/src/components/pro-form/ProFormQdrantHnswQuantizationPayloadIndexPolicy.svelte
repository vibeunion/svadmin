<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import QdrantHnswQuantizationPayloadIndexPolicyInput, {
    DEFAULT_QDRANT_HNSW_QUANTIZATION_PAYLOAD_INDEX_PRESETS,
    inspectQdrantHnswQuantizationPayloadIndexPolicySpec,
    type QdrantHnswQuantizationInspectResult,
    type QdrantHnswQuantizationPresetOption,
  } from '../QdrantHnswQuantizationPayloadIndexPolicyInput.svelte';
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

  export interface ProFormQdrantHnswQuantizationPayloadIndexPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly QdrantHnswQuantizationPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnboundedRamOrSearchOomRisk?: boolean | undefined;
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
      | ((qdrantSpec: string, analysis: QdrantHnswQuantizationInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'collectionName=rag_chunks_prod; quantizationMode=scalar_int8; hnswM=16; efConstruct=128; onDiskVectors=true; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_QDRANT_HNSW_QUANTIZATION_PAYLOAD_INDEX_PRESETS,
    placeholder,
    disallowUnboundedRamOrSearchOomRisk = false,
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
  }: ProFormQdrantHnswQuantizationPayloadIndexPolicyProps = $props();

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
      const res = inspectQdrantHnswQuantizationPayloadIndexPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (
        disallowUnboundedRamOrSearchOomRisk &&
        res.posture === 'unindexed-tenant-scan-or-unbounded-ram-oom-risk'
      ) {
        return 'Qdrant HNSW policy rejects disabled strict_mode search limits, unquantized in-RAM vectors, or hnswM > 48.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: QdrantHnswQuantizationInspectResult,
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
    <QdrantHnswQuantizationPayloadIndexPolicyInput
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
