<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import OpenbaoTransitLeaseSealPolicyInput, {
    DEFAULT_OPENBAO_TRANSIT_LEASE_SEAL_PRESETS,
    inspectOpenbaoTransitLeaseSealPolicySpec,
    type OpenbaoTransitLeaseSealInspectResult,
    type OpenbaoTransitLeaseSealPresetOption,
  } from '../OpenbaoTransitLeaseSealPolicyInput.svelte';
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

  export interface ProFormOpenbaoTransitLeaseSealPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OpenbaoTransitLeaseSealPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowShamirOrFailOpenAuditRisk?: boolean | undefined;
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
      | ((openbaoSpec: string, analysis: OpenbaoTransitLeaseSealInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'mountRealm=transit/ledger-kek-prod; sealMode=kms-hsm; keyRotationDays=30; maxLeaseTtlHours=12; minDecryptionVersionPinned=true; auditDeviceFailClosed=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_OPENBAO_TRANSIT_LEASE_SEAL_PRESETS,
    placeholder,
    disallowShamirOrFailOpenAuditRisk = false,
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
  }: ProFormOpenbaoTransitLeaseSealPolicyProps = $props();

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

  const builtinOpenbaoRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectOpenbaoTransitLeaseSealPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid OpenBao transit & seal policy spec.';
      }
      if (
        disallowShamirOrFailOpenAuditRisk &&
        res.posture === 'manual-shamir-or-failopen-audit-risk'
      ) {
        return 'OpenBao policy rejects sealMode=shamir, unpinned minDecryptionVersion, fail-open audit device, or >168h maxLeaseTtlHours.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinOpenbaoRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: OpenbaoTransitLeaseSealInspectResult,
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
    <OpenbaoTransitLeaseSealPolicyInput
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
