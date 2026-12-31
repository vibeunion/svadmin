<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import DruidMsqDartSegmentCacheHandoffPolicyInput, {
    DEFAULT_DRUID_MSQ_DART_SEGMENT_CACHE_HANDOFF_PRESETS,
    inspectDruidMsqDartSegmentCacheHandoffPolicySpec,
    type DruidMsqDartPolicyInspectResult,
    type DruidMsqDartPolicyPresetOption,
  } from '../DruidMsqDartSegmentCacheHandoffPolicyInput.svelte';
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

  export interface ProFormDruidMsqDartSegmentCacheHandoffPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly DruidMsqDartPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowOrphanedShuffleLeakOrSilentParseDropRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: DruidMsqDartPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'datasourceEngineProfile=clickstream_realtime_v2; msqMaxNumTasks=16; rowsPerSegment=3000000; durableShuffleStorage=true; faultTolerance=true; intermediateStorageCleanerEnabled=true; dartControllerConcurrentQueries=8; dartWorkerConcurrentQueries=12; historicalMergeBuffers=16; segmentCacheLoadingThreads=8; maxParseExceptions=0';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_DRUID_MSQ_DART_SEGMENT_CACHE_HANDOFF_PRESETS,
    placeholder,
    disallowOrphanedShuffleLeakOrSilentParseDropRisk = false,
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
  }: ProFormDruidMsqDartSegmentCacheHandoffPolicyProps = $props();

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
      const res = inspectDruidMsqDartSegmentCacheHandoffPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowOrphanedShuffleLeakOrSilentParseDropRisk && res.posture === 'orphaned-shuffle-leak-silent-parse-drop-or-oversized-segment-risk') {
        return 'Apache Druid policy rejects uncleaned durable shuffle storage leaks, silent maxParseExceptions=-1 drops, or oversized segments.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: DruidMsqDartPolicyInspectResult): void {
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
    <DruidMsqDartSegmentCacheHandoffPolicyInput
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
