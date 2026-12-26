<script lang="ts">
  import { untrack } from 'svelte';
  import CloudEventsEnvelopeInput, {
    DEFAULT_CLOUDEVENTS_ENVELOPE_PRESETS,
    type CloudEventsEnvelopeParseResult,
    type CloudEventsEnvelopePresetOption,
  } from '../CloudEventsEnvelopeInput.svelte';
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

  export interface ProFormCloudEventsEnvelopeProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CloudEventsEnvelopePresetOption[] | undefined;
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
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((envelope: string, analysis: CloudEventsEnvelopeParseResult) => void)
      | undefined;
  }

  const DEFAULT_ENVELOPE =
    'specversion=1.0; id=evt_01J9Z8K4M2; source=urn:svadmin:ledger:orders; type=com.svadmin.ledger.invoice.paid.v1; datacontenttype=application/json';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_ENVELOPE),
    presets = DEFAULT_CLOUDEVENTS_ENVELOPE_PRESETS,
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
    fieldProps,
    onchange,
  }: ProFormCloudEventsEnvelopeProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentEnvelope = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_ENVELOPE;
    })(),
  );

  function handleEnvelopeChange(
    nextEnvelope: string,
    analysis: CloudEventsEnvelopeParseResult,
  ): void {
    value = nextEnvelope;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextEnvelope);
    onchange?.(nextEnvelope, analysis);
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
  {fieldProps}
  value={currentEnvelope}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <CloudEventsEnvelopeInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentEnvelope}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleEnvelopeChange}
    />
  {/snippet}
</ProFormFieldShell>
