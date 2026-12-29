<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CockroachdbMultiRegionSurvivalGoalPolicyInput, {
    DEFAULT_COCKROACHDB_MULTI_REGION_SURVIVAL_GOAL_PRESETS,
    inspectCockroachdbMultiRegionSurvivalGoalPolicySpec,
    type CockroachdbMultiRegionSurvivalGoalInspectResult,
    type CockroachdbMultiRegionSurvivalGoalPresetOption,
  } from '../CockroachdbMultiRegionSurvivalGoalPolicyInput.svelte';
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

  export interface ProFormCockroachdbMultiRegionSurvivalGoalPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CockroachdbMultiRegionSurvivalGoalPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowQuorumLossOrDomicileLeak?: boolean | undefined;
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
    onchange?: ((cockroachdbSpec: string, analysis: CockroachdbMultiRegionSurvivalGoalInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'databaseName=ledger_global_prod; survivalGoal=region; numRegions=3; replicationFactor=5; closedTimestampTargetMs=3000; followerReadStalenessSec=5; requireSuperRegionDataDomicile=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_COCKROACHDB_MULTI_REGION_SURVIVAL_GOAL_PRESETS,
    placeholder,
    disallowQuorumLossOrDomicileLeak = false,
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
  }: ProFormCockroachdbMultiRegionSurvivalGoalPolicyProps = $props();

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
      const res = inspectCockroachdbMultiRegionSurvivalGoalPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowQuorumLossOrDomicileLeak && res.posture === 'quorum-loss-under-region-failure-or-domicile-leak-risk') {
        return 'CockroachDB multi-region policy rejects unpinned super-region data domicile, REGION survival with <3 regions or RF<5, or >20s closed-timestamp target.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: CockroachdbMultiRegionSurvivalGoalInspectResult): void {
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
    <CockroachdbMultiRegionSurvivalGoalPolicyInput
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
