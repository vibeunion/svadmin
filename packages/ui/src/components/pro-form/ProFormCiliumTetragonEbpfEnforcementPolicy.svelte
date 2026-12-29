<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CiliumTetragonEbpfEnforcementPolicyInput, {
    DEFAULT_CILIUM_TETRAGON_EBPF_ENFORCEMENT_PRESETS,
    inspectCiliumTetragonEbpfEnforcementPolicySpec,
    type CiliumTetragonEbpfEnforcementInspectResult,
    type CiliumTetragonEbpfEnforcementPresetOption,
  } from '../CiliumTetragonEbpfEnforcementPolicyInput.svelte';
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

  export interface ProFormCiliumTetragonEbpfEnforcementPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CiliumTetragonEbpfEnforcementPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowUnscopedSigkillOrRingbufDrop?: boolean | undefined;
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
    onchange?: ((tetragonSpec: string, analysis: CiliumTetragonEbpfEnforcementInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'tracingPolicyName=tp-priv-esc-kprobe-prod; enforcementAction=Sigkill; ringBufferSizeMb=64; sigkillRateLimitPerMin=60; kprobeBinaryAllowlistCount=12; enforceNamespacePodSelector=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_CILIUM_TETRAGON_EBPF_ENFORCEMENT_PRESETS,
    placeholder,
    disallowUnscopedSigkillOrRingbufDrop = false,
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
  }: ProFormCiliumTetragonEbpfEnforcementPolicyProps = $props();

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
      const res = inspectCiliumTetragonEbpfEnforcementPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowUnscopedSigkillOrRingbufDrop && res.posture === 'unscoped-cluster-sigkill-storm-or-ringbuf-drop-risk') {
        return 'Cilium Tetragon policy rejects unscoped cluster-wide kprobe enforcement, <8MB eBPF ring buffer, or >1,500/min Sigkill rate ceiling.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: CiliumTetragonEbpfEnforcementInspectResult): void {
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
    <CiliumTetragonEbpfEnforcementPolicyInput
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
