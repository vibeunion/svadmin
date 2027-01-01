<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import OtelEbpfObiCapabilityPropagationPolicyInput, {
    DEFAULT_OTEL_EBPF_OBI_CAPABILITY_PROPAGATION_PRESETS,
    inspectOtelEbpfObiCapabilityPropagationPolicySpec,
    type OtelEbpfObiPolicyInspectResult,
    type OtelEbpfObiPresetOption,
  } from '../OtelEbpfObiCapabilityPropagationPolicyInput.svelte';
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

  export interface ProFormOtelEbpfObiCapabilityPropagationPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly OtelEbpfObiPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowPrivilegedOrCardinalityExplosionRisk?: boolean | undefined;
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
    onchange?: ((spec: string, analysis: OtelEbpfObiPolicyInspectResult) => void) | undefined;
  }

  const DEFAULT_SPEC = 'ebpfAgentProfile=k8s_mesh_obi_daemonset; kernelVersion=6.6; perfEventParanoid=2; privilegedContainer=false; enforceSysCaps=true; contextPropagation=headers; routesUnmatchMode=low-cardinality; tracingMountPresent=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_OTEL_EBPF_OBI_CAPABILITY_PROPAGATION_PRESETS,
    placeholder,
    disallowPrivilegedOrCardinalityExplosionRisk = false,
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
  }: ProFormOtelEbpfObiCapabilityPropagationPolicyProps = $props();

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
      const res = inspectOtelEbpfObiCapabilityPropagationPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowPrivilegedOrCardinalityExplosionRisk && res.posture === 'privileged-daemonset-or-cardinality-explosion-risk') {
        return 'OTel eBPF OBI policy rejects privileged:true DaemonSets, disabled enforce_sys_caps, or wildcard unmatched routes.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: OtelEbpfObiPolicyInspectResult): void {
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
    <OtelEbpfObiCapabilityPropagationPolicyInput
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
