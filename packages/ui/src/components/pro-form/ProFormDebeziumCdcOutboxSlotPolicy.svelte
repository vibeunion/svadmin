<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import DebeziumCdcOutboxSlotPolicyInput, {
    DEFAULT_DEBEZIUM_CDC_OUTBOX_SLOT_PRESETS,
    inspectDebeziumCdcOutboxSlotPolicySpec,
    type DebeziumCdcOutboxSlotInspectResult,
    type DebeziumCdcOutboxSlotPresetOption,
  } from '../DebeziumCdcOutboxSlotPolicyInput.svelte';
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

  export interface ProFormDebeziumCdcOutboxSlotPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly DebeziumCdcOutboxSlotPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowWalBloatOrPrecisionLossRisk?: boolean | undefined;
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
      | ((debeziumSpec: string, analysis: DebeziumCdcOutboxSlotInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'connectorName=ledger-outbox-pg-cdc; snapshotMode=no_data; heartbeatIntervalMs=10000; decimalHandlingMode=precise; tombstonesOnDelete=true; maxQueueSize=8192';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_DEBEZIUM_CDC_OUTBOX_SLOT_PRESETS,
    placeholder,
    disallowWalBloatOrPrecisionLossRisk = false,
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
  }: ProFormDebeziumCdcOutboxSlotPolicyProps = $props();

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

  const builtinDebeziumRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectDebeziumCdcOutboxSlotPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid Debezium CDC outbox slot policy spec.';
      }
      if (
        disallowWalBloatOrPrecisionLossRisk &&
        res.posture === 'wal-bloat-or-float-precision-loss-risk'
      ) {
        return 'Debezium CDC outbox policy rejects decimalHandlingMode=double, >60s WAL heartbeat intervals, or >32,768 queue sizes.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([
    builtinDebeziumRule,
    ...(rules ?? []),
  ]);

  function handleSpecChange(
    nextSpec: string,
    analysis: DebeziumCdcOutboxSlotInspectResult,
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
    <DebeziumCdcOutboxSlotPolicyInput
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
