<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import RabbitmqQuorumQueueDeliveryPolicyInput, {
    DEFAULT_RABBITMQ_QUORUM_QUEUE_DELIVERY_PRESETS,
    inspectRabbitmqQuorumQueueDeliveryPolicySpec,
    type RabbitmqQuorumQueueDeliveryInspectResult,
    type RabbitmqQuorumQueueDeliveryPresetOption,
  } from '../RabbitmqQuorumQueueDeliveryPolicyInput.svelte';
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

  export interface ProFormRabbitmqQuorumQueueDeliveryPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly RabbitmqQuorumQueueDeliveryPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowDropHeadOrEvenQuorumRisk?: boolean | undefined;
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
      | ((rabbitmqSpec: string, analysis: RabbitmqQuorumQueueDeliveryInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'queueName=orders.settlement.quorum; initialGroupSize=5; deliveryLimit=10; deadLetterStrategy=at_least_once; overflowBehavior=reject_publish; consumerTimeoutMs=900000';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_RABBITMQ_QUORUM_QUEUE_DELIVERY_PRESETS,
    placeholder,
    disallowDropHeadOrEvenQuorumRisk = false,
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
  }: ProFormRabbitmqQuorumQueueDeliveryPolicyProps = $props();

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

  const builtinRabbitmqRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectRabbitmqQuorumQueueDeliveryPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid RabbitMQ quorum queue delivery policy spec.';
      }
      if (
        disallowDropHeadOrEvenQuorumRisk &&
        res.posture === 'drop-head-dataloss-or-even-quorum-risk'
      ) {
        return 'RabbitMQ quorum queue policy rejects even Raft initialGroupSize, overflowBehavior=drop_head, or <60s consumerTimeoutMs.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([
    builtinRabbitmqRule,
    ...(rules ?? []),
  ]);

  function handleSpecChange(
    nextSpec: string,
    analysis: RabbitmqQuorumQueueDeliveryInspectResult,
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
    <RabbitmqQuorumQueueDeliveryPolicyInput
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
