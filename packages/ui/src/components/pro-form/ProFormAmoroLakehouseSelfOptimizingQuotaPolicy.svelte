<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import AmoroLakehouseSelfOptimizingQuotaPolicyInput, {
    DEFAULT_AMORO_LAKEHOUSE_SELF_OPTIMIZING_QUOTA_PRESETS,
    inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec,
    type AmoroSelfOptimizingPolicyInspectResult,
    type AmoroSelfOptimizingPolicyPresetOption,
  } from '../AmoroLakehouseSelfOptimizingQuotaPolicyInput.svelte';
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

  export interface ProFormAmoroLakehouseSelfOptimizingQuotaPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly AmoroSelfOptimizingPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowDanglingDeletesOrDualCompactorRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: AmoroSelfOptimizingPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'optimizerGroupProfile=amoro-flink-iceberg-prod; targetFileSizeMb=128; minorTriggerSmallFileCount=12; fullOptimizingScheduleMode=daily-offpeak; snapshotKeepHours=72; externalConcurrentCompactorDisabled=true; optimizerFailoverMaxRetries=4';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_AMORO_LAKEHOUSE_SELF_OPTIMIZING_QUOTA_PRESETS,
    placeholder,
    disallowDanglingDeletesOrDualCompactorRisk = false,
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
  }: ProFormAmoroLakehouseSelfOptimizingQuotaPolicyProps = $props();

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
      const res = inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowDanglingDeletesOrDualCompactorRisk && res.posture === 'full-pass-disabled-dual-compactor-collision-or-short-snapshot-risk') {
        return 'Apache Amoro policy rejects disabled full position-delete rewrites, concurrent external compactor OCC collisions, or <12h snapshot retention.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: AmoroSelfOptimizingPolicyInspectResult): void {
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
    <AmoroLakehouseSelfOptimizingQuotaPolicyInput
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
