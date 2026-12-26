<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import KafkaTopicPartitionUriInput, {
    DEFAULT_KAFKA_TOPIC_PARTITION_URI_PRESETS,
    type KafkaTopicPartitionUriParseResult,
    type KafkaTopicPartitionUriPresetOption,
  } from '../KafkaTopicPartitionUriInput.svelte';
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

  export interface ProFormKafkaTopicPartitionUriProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly KafkaTopicPartitionUriPresetOption[] | undefined;
    placeholder?: string | undefined;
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
      | ((uri: string, analysis: KafkaTopicPartitionUriParseResult) => void)
      | undefined;
  }

  const DEFAULT_KAFKA_URI =
    'kafka://prod-events-eu1/ledger.settlement.v2/12@849201';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_KAFKA_URI),
    presets = DEFAULT_KAFKA_TOPIC_PARTITION_URI_PRESETS,
    placeholder,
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
  }: ProFormKafkaTopicPartitionUriProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentUri = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_KAFKA_URI;
    })(),
  );

  function handleUriChange(
    nextUri: string,
    analysis: KafkaTopicPartitionUriParseResult,
  ): void {
    value = nextUri;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextUri);
    onchange?.(nextUri, analysis);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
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
  value={currentUri}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <KafkaTopicPartitionUriInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentUri}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Kafka topic partition URI'}
      onchange={handleUriChange}
    />
  {/snippet}
</ProFormFieldShell>
