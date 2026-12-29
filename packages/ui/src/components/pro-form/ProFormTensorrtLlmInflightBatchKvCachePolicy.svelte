<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import TensorrtLlmInflightBatchKvCachePolicyInput, {
    DEFAULT_TENSORRT_LLM_INFLIGHT_BATCH_KV_CACHE_PRESETS,
    inspectTensorrtLlmInflightBatchKvCachePolicySpec,
    type TensorrtLlmInflightBatchInspectResult,
    type TensorrtLlmInflightBatchPresetOption,
  } from '../TensorrtLlmInflightBatchKvCachePolicyInput.svelte';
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

  export interface ProFormTensorrtLlmInflightBatchKvCachePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly TensorrtLlmInflightBatchPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnchunkedOomOrSharedLoraLeakRisk?: boolean | undefined;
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
      | ((trtllmSpec: string, analysis: TensorrtLlmInflightBatchInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'engineProfile=trtllm-llama3-70b-tp4-prod; kvCacheQuantMode=fp8_e4m3; maxNumTokens=16384; kvCacheFreeGpuMemFraction=0.85; schedulerPolicy=guaranteed_no_evict; enableChunkedContext=true; enforceLoraCacheIsolation=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_TENSORRT_LLM_INFLIGHT_BATCH_KV_CACHE_PRESETS,
    placeholder,
    disallowUnchunkedOomOrSharedLoraLeakRisk = false,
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
  }: ProFormTensorrtLlmInflightBatchKvCachePolicyProps = $props();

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
      const res = inspectTensorrtLlmInflightBatchKvCachePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnchunkedOomOrSharedLoraLeakRisk && res.posture === 'unchunked-oom-or-shared-lora-leak-risk') {
        return 'TensorRT-LLM policy rejects unchunked high-memory OOM or shared multi-tenant LoRA cache leak risk.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: TensorrtLlmInflightBatchInspectResult): void {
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
    <TensorrtLlmInflightBatchKvCachePolicyInput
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
