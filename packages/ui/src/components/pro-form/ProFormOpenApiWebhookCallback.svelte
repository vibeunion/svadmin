<script lang="ts">
  import { untrack } from 'svelte';
  import OpenApiWebhookCallbackInput, {
    DEFAULT_OPENAPI_WEBHOOK_CALLBACK_PRESETS,
    type OpenApiWebhookInspectResult,
    type OpenApiWebhookPresetOption,
  } from '../OpenApiWebhookCallbackInput.svelte';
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

  export interface ProFormOpenApiWebhookCallbackProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpenApiWebhookPresetOption[] | undefined;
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
      | ((callbackSpec: string, analysis: OpenApiWebhookInspectResult) => void)
      | undefined;
  }

  const DEFAULT_CALLBACK_SPEC =
    'event=payment.settled; expr={$request.body#/callbackUrl}; scheme=tls; sigHeader=X-Webhook-Signature-256; idempotencyHeader=X-Webhook-Delivery-Id; maxRetries=5';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_CALLBACK_SPEC),
    presets = DEFAULT_OPENAPI_WEBHOOK_CALLBACK_PRESETS,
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
  }: ProFormOpenApiWebhookCallbackProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentCallbackSpec = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_CALLBACK_SPEC;
    })(),
  );

  function handleCallbackChange(
    nextCallbackSpec: string,
    analysis: OpenApiWebhookInspectResult,
  ): void {
    value = nextCallbackSpec;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextCallbackSpec);
    onchange?.(nextCallbackSpec, analysis);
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
  value={currentCallbackSpec}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <OpenApiWebhookCallbackInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentCallbackSpec}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleCallbackChange}
    />
  {/snippet}
</ProFormFieldShell>
