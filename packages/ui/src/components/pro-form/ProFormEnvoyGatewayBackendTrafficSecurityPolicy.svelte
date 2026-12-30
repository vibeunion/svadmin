<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import EnvoyGatewayBackendTrafficSecurityPolicyInput, {
    DEFAULT_ENVOY_GATEWAY_BACKEND_TRAFFIC_SECURITY_PRESETS,
    inspectEnvoyGatewayBackendTrafficSecurityPolicySpec,
    type EnvoyGatewayPolicyInspectResult,
    type EnvoyGatewayPolicyPresetOption,
  } from '../EnvoyGatewayBackendTrafficSecurityPolicyInput.svelte';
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

  export interface ProFormEnvoyGatewayBackendTrafficSecurityPolicyProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly EnvoyGatewayPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    disallowBufferedExtprocOrQuic0RttReplayRisk?: boolean | undefined;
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
      | ((spec: string, analysis: EnvoyGatewayPolicyInspectResult) => void)
      | undefined;
  }

  const DEFAULT_SPEC = 'policyProfile=eg-ai-edge-prod; maxParallelRequests=2048; retryBudgetPercent=10; minRetryConcurrency=3; remoteJwksCacheDurationSec=300; extProcBodyMode=Streamed; rejectQuic0RttEarlyDataOnMutations=true';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_SPEC),
    presets = DEFAULT_ENVOY_GATEWAY_BACKEND_TRAFFIC_SECURITY_PRESETS,
    placeholder,
    disallowBufferedExtprocOrQuic0RttReplayRisk = false,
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
  }: ProFormEnvoyGatewayBackendTrafficSecurityPolicyProps = $props();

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
      const res = inspectEnvoyGatewayBackendTrafficSecurityPolicySpec(str);
      if (!res.valid) {
        return res.error ?? 'Invalid policy specification.';
      }
      if (disallowBufferedExtprocOrQuic0RttReplayRisk && res.posture === 'unbounded-circuitbreaker-buffered-extproc-or-quic-0rtt-replay-risk') {
        return 'Envoy Gateway policy rejects unbounded CircuitBreaker concurrency, Buffered ext_proc OOM risk, or QUIC 0-RTT early data on mutations.';
      }
      return undefined;
    },
  };

  const mergedRules = $derived<readonly FormRule[]>([builtinPolicyRule, ...(rules ?? [])]);

  function handleSpecChange(nextSpec: string, analysis: EnvoyGatewayPolicyInspectResult): void {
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
    <EnvoyGatewayBackendTrafficSecurityPolicyInput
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
