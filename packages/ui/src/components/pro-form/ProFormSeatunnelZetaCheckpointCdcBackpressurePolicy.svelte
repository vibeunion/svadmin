<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import SeatunnelZetaCheckpointCdcBackpressurePolicyInput, {
    DEFAULT_SEATUNNEL_ZETA_CHECKPOINT_CDC_BACKPRESSURE_PRESETS,
    inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec,
    type SeatunnelZetaPolicyInspectResult,
    type SeatunnelZetaPolicyPresetOption,
  } from '../SeatunnelZetaCheckpointCdcBackpressurePolicyInput.svelte';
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

  export interface ProFormSeatunnelZetaCheckpointCdcBackpressurePolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly SeatunnelZetaPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowLocalfileOrCdcBackpressureRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: SeatunnelZetaPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'engineJobProfile=mysql_cdc_paimon_zeta; checkpointIntervalMs=300000; checkpointTimeoutMs=30000; checkpointStoragePlugin=s3; storageNamespace=/seatunnel/checkpoint/; maxRetainedCheckpoints=20; dynamicSlotEnabled=true; jobScheduleStrategy=REJECT; exactlyOnceEnabled=true; cdcParallelism=8; serverIdSpanWidth=16; startupMode=initial; stopMode=never';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_SEATUNNEL_ZETA_CHECKPOINT_CDC_BACKPRESSURE_PRESETS,
    placeholder,
    disallowLocalfileOrCdcBackpressureRisk = false,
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
  }: ProFormSeatunnelZetaCheckpointCdcBackpressurePolicyProps = $props();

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
      const res = inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowLocalfileOrCdcBackpressureRisk && res.posture === 'deprecated-localfile-or-cdc-backpressure-stall-risk') {
        return 'Apache SeaTunnel 2.3.9+ Zeta policy rejects deprecated localfile storage or insufficient retained checkpoints / server-id span.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: SeatunnelZetaPolicyInspectResult): void {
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
    <SeatunnelZetaCheckpointCdcBackpressurePolicyInput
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
