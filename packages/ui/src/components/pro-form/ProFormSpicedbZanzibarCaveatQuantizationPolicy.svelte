<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import SpicedbZanzibarCaveatQuantizationPolicyInput, {
    DEFAULT_SPICEDB_ZANZIBAR_CAVEAT_QUANTIZATION_PRESETS,
    inspectSpicedbZanzibarCaveatQuantizationPolicySpec,
    type SpicedbZanzibarCaveatQuantizationInspectResult,
    type SpicedbZanzibarCaveatQuantizationPresetOption,
  } from '../SpicedbZanzibarCaveatQuantizationPolicyInput.svelte';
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

  export interface ProFormSpicedbZanzibarCaveatQuantizationPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly SpicedbZanzibarCaveatQuantizationPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowNewEnemyOrCaveatDos?: boolean | undefined;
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
      | ((spicedbSpec: string, analysis: SpicedbZanzibarCaveatQuantizationInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC =
    'datastoreEngine=cockroachdb; quantizationIntervalSec=5; followerReadDelaySec=4; maxCaveatExpressionBytes=2048; dispatchChunkSize=100; zedTokenFullConsistencyOnWrite=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_SPICEDB_ZANZIBAR_CAVEAT_QUANTIZATION_PRESETS,
    placeholder,
    disallowNewEnemyOrCaveatDos = false,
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
  }: ProFormSpicedbZanzibarCaveatQuantizationPolicyProps = $props();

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

  const builtinSpicedbRule: FormRule = {
    validator: (val: unknown): string | undefined => {
      const str = typeof val === 'string' ? val.trim() : '';
      if (!str) return undefined;
      const res = inspectSpicedbZanzibarCaveatQuantizationPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid SpiceDB Zanzibar caveat & quantization policy spec.';
      }
      if (
        disallowNewEnemyOrCaveatDos &&
        res.posture === 'new-enemy-stale-zedtoken-or-caveat-dos-risk'
      ) {
        return 'SpiceDB policy rejects disabled ZedToken write consistency fence, >60s quantization window, >16KB caveat payload, or >500 dispatch chunk fanout.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinSpicedbRule, ...(rules ?? [])]);

  function handleSpecChange(
    nextSpec: string,
    analysis: SpicedbZanzibarCaveatQuantizationInspectResult,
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
    <SpicedbZanzibarCaveatQuantizationPolicyInput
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
