<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import StrimziKafkaKraftNodepoolQuorumPolicyInput, {
    DEFAULT_STRIMZI_KAFKA_KRAFT_NODEPOOL_QUORUM_PRESETS,
    inspectStrimziKafkaKraftNodepoolQuorumPolicySpec,
    type StrimziKraftNodepoolPolicyInspectResult,
    type StrimziKraftNodepoolPresetOption,
  } from '../StrimziKafkaKraftNodepoolQuorumPolicyInput.svelte';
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

  export interface ProFormStrimziKafkaKraftNodepoolQuorumPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly StrimziKraftNodepoolPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowCombinedRoleOrIsrLossRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: StrimziKraftNodepoolPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'clusterNodepoolProfile=payments_kraft_prod; kraftMode=enabled; poolRoleSeparation=dedicated; controllerVoterReplicas=3; brokerReplicas=6; defaultReplicationFactor=3; minInsyncReplicas=2; underReplicatedPartitions=0; cruiseControlAutoRebalance=true; drainCleanerEnabled=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_STRIMZI_KAFKA_KRAFT_NODEPOOL_QUORUM_PRESETS,
    placeholder,
    disallowCombinedRoleOrIsrLossRisk = false,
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
  }: ProFormStrimziKafkaKraftNodepoolQuorumPolicyProps = $props();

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
      const res = inspectStrimziKafkaKraftNodepoolQuorumPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowCombinedRoleOrIsrLossRisk && res.posture === 'combined-role-or-single-voter-isr-loss-risk') {
        return 'CNCF Strimzi KRaft policy rejects combined [controller,broker] pools, single-voter quorums, or min.insync.replicas < 2.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: StrimziKraftNodepoolPolicyInspectResult): void {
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
    <StrimziKafkaKraftNodepoolQuorumPolicyInput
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
