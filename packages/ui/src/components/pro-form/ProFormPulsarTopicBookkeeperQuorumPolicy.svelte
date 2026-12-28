<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import PulsarTopicBookkeeperQuorumPolicyInput, {
    DEFAULT_PULSAR_TOPIC_BOOKKEEPER_QUORUM_PRESETS,
    inspectPulsarTopicBookkeeperQuorumPolicySpec,
    type PulsarTopicBookkeeperQuorumInspectResult,
    type PulsarTopicBookkeeperQuorumPresetOption,
  } from '../PulsarTopicBookkeeperQuorumPolicyInput.svelte';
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

  export interface ProFormPulsarTopicBookkeeperQuorumPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly PulsarTopicBookkeeperQuorumPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowAck1OrBacklogEvictionRisk?: boolean | undefined;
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
      | ((pulsarSpec: string, analysis: PulsarTopicBookkeeperQuorumInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'topicNamespace=persistent.payments/ledger-events; ensembleSize=3; writeQuorum=3; ackQuorum=2; deduplicationEnabled=true; backlogQuotaRetentionPolicy=producer_request_hold';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_PULSAR_TOPIC_BOOKKEEPER_QUORUM_PRESETS,
    placeholder,
    disallowAck1OrBacklogEvictionRisk = false,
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
  }: ProFormPulsarTopicBookkeeperQuorumPolicyProps = $props();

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

  const builtinPulsarRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectPulsarTopicBookkeeperQuorumPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Apache Pulsar BookKeeper quorum policy spec.';
      }
      if (
        disallowAck1OrBacklogEvictionRisk &&
        res.posture === 'ack1-dataloss-or-evict-backlog-risk'
      ) {
        return 'Pulsar BookKeeper policy rejects ensembleSize<3, ackQuorum<2, or consumer_backlog_eviction silent message loss.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([
    builtinPulsarRule,
    ...(rules ?? []),
  ]);

  function handleSpecChange(
    nextSpec: string,
    analysis: PulsarTopicBookkeeperQuorumInspectResult,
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
    <PulsarTopicBookkeeperQuorumPolicyInput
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
